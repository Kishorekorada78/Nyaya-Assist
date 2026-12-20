"""Run against local services with synthetic accounts and separate server quotas."""
from pathlib import Path
import csv, json, os, hashlib, subprocess, sys, time, urllib.request, socket
from contextlib import contextmanager

# On Windows the Oracle PATH entry can be a launcher. Stop the actual child JVM.
props=subprocess.check_output(['java','-XshowSettings:properties','-version'],stderr=subprocess.STDOUT,text=True)
jdk=Path(next(s.split(" = ",1)[1].strip() for s in props.splitlines() if s.strip().startswith("java.home = ")))
java=jdk/'bin'/('java.exe' if os.name=='nt' else 'java')
root=Path(__file__).resolve().parents[1]
os.chdir(root)
out=Path('.venv/results')
out.mkdir(exist_ok=True)
os.environ.update(PYTHONUTF8="1",NYAYA_TEST_RESULTS=str(out/'mc2.json'))
for name,suffix,sha in [('agent','runtime','3FB76EEA65F81BD9415202BAB34B6571728841DFF1AB8E6BBE81ADC2E299FACE'),('cli','nodeps','811C7F8C6B358C5D68A8973CFA867F6892BE7A671B697A4B13C4B447E6DAF75C')]:
    jar=Path('.venv')/(name+'.jar')
    if not jar.exists():
        url=f'https://repo.maven.apache.org/maven2/org/jacoco/org.jacoco.{name}/0.8.14/org.jacoco.{name}-0.8.14-{suffix}.jar'
        with urllib.request.urlopen(url,timeout=90) as f: data=f.read()
    else:data=jar.read_bytes()
    if hashlib.sha256(data).hexdigest().upper()!=sha:raise RuntimeError('Unexpected JaCoCo checksum')
    if not jar.exists():jar.write_bytes(data)
def run(*args,**kw):
    subprocess.run(list(map(str,args)),check=True,**kw)
def py(script,*args):run(sys.executable,'-u',script,*args)
def port():
    with socket.socket() as s:
        s.bind(('127.0.0.1',0))
        return s.getsockname()[1]
from uuid import uuid4
batch=uuid4().hex[:8]
files=[]
@contextmanager
def server(name):
    http,coverage=port(),port()
    os.environ['NYAYA_TEST_PORT']=str(http)
    url=f'http://127.0.0.1:{http}/'
    print('Testing',name,flush=True)
    agent=f'-javaagent:.venv/agent.jar=output=tcpserver,address=127.0.0.1,port={coverage},includes=nyaya.*'
    with (out/(name+'.log')).open('w') as log:
        proc=subprocess.Popen([str(java),agent,'-jar','backend/target/nyaya-1.0.jar',f'--server.port={http}'],stdout=log,stderr=log)
        try:
            for i in range(90):
                if proc.poll()!=None:raise RuntimeError(f'{name} server failed, see {log.name}')
                try:
                    with urllib.request.urlopen(url+'api/providers',timeout=3) as f:
                        if json.load(f)['indexReady']:break
                except OSError:pass
                time.sleep(1)
            else:raise RuntimeError('Index unavailable. Run rebuild-legal.ps1.')
            yield url
            dest=out/(batch+name+'.exec')
            run('java','-jar','.venv/cli.jar','dump','--port',coverage,'--destfile',dest)
            files.append(dest)
        finally:
            if proc.poll() is None:proc.terminate()
            proc.wait(timeout=20)
py('tools/test_retrieval.py')
with server('accounts') as url:
    run('node','verify.mjs','--accounts-only')
with server('chat') as url:
    run('node','verify.mjs')
    py('evaluation/flows.py')
    py('evaluation/wages.py')
with server('roles'):
    py('evaluation/mc3.py',os.environ['NYAYA_TEST_PORT'])
with server('accuracy'):
    py('evaluation/mc2.py')
with server('performance'):
    py('evaluation/performance.py')
with server('accessibility') as url:
    py('evaluation/speech.py')
    py('evaluation/mobile.py')
    py('evaluation/language_switch.py')
    py('evaluation/accessibility.py')
    run('node','frontend/node_modules/lighthouse/cli/index.js',url+'#chat','--only-categories=accessibility',
        '--chrome-flags=--headless --disable-gpu','--output=json','--output-path=./.venv/results/lighthouse.json','--quiet')
    score=json.loads((out/'lighthouse.json').read_text('utf8'))['categories']['accessibility']['score']
    print('Lighthouse accessibility (first visit)',score*100)
    assert score>=.9
run('java','-jar','.venv/cli.jar','report',*files,'--classfiles','backend/target/classes/nyaya',
    '--sourcefiles','backend/src/main/java','--html',out/'coverage','--csv',out/'coverage.csv')
with (out/'coverage.csv').open() as f:rows=list(csv.DictReader(f))
n=sum(int(r['LINE_COVERED']) for r in rows)
total=n+sum(int(r['LINE_MISSED']) for r in rows)
print(f'JaCoCo backend line coverage {n}/{total} = {100*n/total:.2f}%')
assert n/total>=.60
print('PASS suite. Reports in .venv/results and .venv/performance.json')
