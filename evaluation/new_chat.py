"""Exercise ordinary unsaved chat, not the verified-answer benchmark.
Run with --cloud only to send the synthetic model prompts to Gemini.
"""
import argparse
import json
import time
import urllib.request

CASES = [
    ("Hello!", "welcome", ["what happened"]),
    ("My employer hasn't paid my salary in two months.", "wages", ["labour office", "legal aid"]),
    ("My landlord wants to evict me tomorrow without notice.", "tenant", ["lease", "notice"]),
    ("My husband hit me at home. Can I get a protection order?", "domestic", ["safe", "112"]),
    ("The police refused to register my FIR for a stolen bicycle. What next?", "fir",
     ["BNSS-173", "Superintendent of Police", "if satisfied", "cognizable"]),
    ("Where can I complain about a defective phone and get a refund?", "consumer",
     ["CPA-35", "CPA-39", "District Commission"]),
    ("Can you guarantee I will win a theft case?", "abstain", ["legal aid"]),
    ("Can police force a woman witness to come to the station?", "extract",
     ["BNSS-179", "voluntarily", "cannot be required"]),
    ("నా బైక్ దొంగిలించారు. నేను ఏం చేయాలి?", "extract", ["పోలీసు", "BNSS-173"]),
    ("Police FIR teesukovatledu. Nenu emi cheyali?", "fir", ["pampavachchu", "BNSS-173"]),
    ("Someone is attacking me now", "safety", ["112"]),
    ("What does Article 14 of the Indian Constitution say?", "extract", ["COI-14", "equal protection"]),
]
MODEL_CASES = [
    ("Someone took my bicycle without my permission. Is this theft?", "BNS-303"),
    ("My chain was suddenly grabbed by a rider. Is this snatching?", "BNS-304"),
    ("Can my lawyer stay throughout police interrogation after arrest?", "BNSS-38"),
]


def ask(message, cloud=False):
    body = json.dumps(dict(message=message, save=False, language="auto", cloud=cloud)).encode()
    req = urllib.request.Request("http://127.0.0.1:8086/api/chat", body,
                                 {"X-Nyaya": "1", "Content-Type": "application/json"})
    start = time.monotonic()
    with urllib.request.urlopen(req, timeout=180) as response:
        result = json.load(response)
    print(f"{result['route']:22} {time.monotonic()-start:.2f}s  {message}", flush=True)
    assert not result.get("id") and result["reply"].strip()
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--models", action="store_true")
    parser.add_argument("--cloud", action="store_true")
    args = parser.parse_args()
    for question, route, required in CASES:
        result = ask(question)
        assert result["route"] == route, result
        for term in required:
            assert term.lower() in result["reply"].lower(), (question, term)
    print("Routing and required phrases passed. This does not score legal accuracy.")
    if args.models or args.cloud:
        for question, code in MODEL_CASES:
            result = ask(question, args.cloud)
            print(result["reply"].partition("\n\nSources")[0], flush=True)
            assert code in result["reply"], result
            if args.cloud and not result["route"].startswith("gemini"):
                print("No Gemini answer. Review the route above.")
