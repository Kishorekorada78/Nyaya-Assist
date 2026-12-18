package nyaya;

/** Readable keyboard spelling for Telugu output. Preserve Latin words and citations. */
final class TeluguLatin {
    private static final String CONSONANTS="కఖగఘఙచఛజఝఞటఠడఢణతథదధనపఫబభమయరఱలళవశషసహ";
    private static final String[] LETTERS="k kh g gh ng ch chh j jh ny t th d dh n t th d dh n p ph b bh m y r r l l v sh sh s h".split(" ");
    private static final String VOWELS="అఆఇఈఉఊఋౠఎఏఐఒఓఔ";
    private static final String MARKS=" ాిీుూృౄెేైొోౌ";
    private static final String[] SOUNDS="a aa i ee u oo ru roo e e ai o o au".split(" ");

    static String convert(String text){
        StringBuilder out=new StringBuilder();
        for(int i=0;i<text.length();i++){
            char c=text.charAt(i), next=i+1<text.length()?text.charAt(i+1):0;
            int pos=CONSONANTS.indexOf(c), v=VOWELS.indexOf(c);
            if(pos>=0){
                out.append(LETTERS[pos]);
                int mark=MARKS.indexOf(next);
                if(next=='్')i++;
                else if(mark>0){out.append(SOUNDS[mark]);i++;}
                else out.append('a');
            }else if(v>=0)out.append(SOUNDS[v]);
            else if(c=='ం'||c=='ఁ')out.append("కఖగఘచఛజఝటఠడఢతథదధ".indexOf(next)>=0?'n':'m');
            else if(c=='ః')out.append("h");
            else if(c>='౦'&&c<='౯')out.append(c-'౦');
            else if(c!='\u200c' && c!='\u200d')out.append(c);
        }
        return out.toString();
    }
}
