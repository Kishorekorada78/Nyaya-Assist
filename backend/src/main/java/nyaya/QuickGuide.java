package nyaya;

/** Reading prompts for retrieved provisions. The quotation remains in its original language. */
final class QuickGuide {
    private QuickGuide() {}
    static String forSection(String code, ReplyLanguage lang) {
        int i=switch(lang){case EN->0;case TE->1;case HI->2;case TA->3;case ROMAN->4;};
        String[] topic=switch(code){
            case "BNSS-173" -> new String[]{"For FIR refusal, check subsection (4) and the guided police complaint.","ఎఫ్ఐఆర్ నమోదు చేయకపోతే ఉపవిభాగం (4), పోలీసు ఫిర్యాదు నమూనా చూడండి.","FIR दर्ज न हो तो उपधारा (4) और पुलिस शिकायत का मसौदा देखें।","FIR பதிவு மறுக்கப்பட்டால் உட்பிரிவு (4) மற்றும் காவல் புகார் வரைவைப் பாருங்கள்.","FIR namodu cheyakapothe subsection (4), police firyaadu namoona choodandi."};
            case "BNSS-179" -> new String[]{"Check the witness attendance rule and its exceptions.","సాక్షి హాజరు నిబంధన, మినహాయింపులు చూడండి.","गवाह की उपस्थिति के नियम और अपवाद देखें।","சாட்சி ஆஜராகும் விதியையும் விதிவிலக்குகளையும் பார்க்கவும்.","Saakshi haajaru niyamam, minahaayimpulu choodandi."};
            case "COI-21A" -> new String[]{"Read the education provision, including its age range.","విద్యా హక్కు, వయస్సు పరిమితి చూడండి.","शिक्षा के अधिकार और आयु सीमा को देखें।","கல்வி உரிமையையும் வயது வரம்பையும் பாருங்கள்.","Vidya hakku mariyu vayasu parimiti choodandi."};
            case "BNS-303" -> new String[]{"Check the definition of theft and its exceptions.","దొంగతనం నిర్వచనం చూడండి.","चोरी की परिभाषा देखें।","திருட்டின் வரையறையைப் பார்க்கவும்.","Dongatanam nirvachanam choodandi."};
            case "LSA-12" -> new String[]{"Check legal aid eligibility and use Find help to contact your district office.","న్యాయ సహాయ అర్హత చూసి జిల్లా కార్యాలయాన్ని సంప్రదించండి.","पात्रता जाँचकर जिला विधिक सेवा कार्यालय से संपर्क करें।","தகுதியைப் பார்த்து மாவட்ட சட்ட சேவைகள் அலுவலகத்தை அணுகவும்.","Arhata choosi jilla nyaya sahaaya kaaryaalayanni sampradinchandi."};
            default -> new String[]{"Possible match. Check the conditions before acting.","సరిపోలే చట్టం కావచ్చు. షరతులు చూడండి.","संभावित मिलान। लागू शर्तें जाँचें।","பொருந்தக்கூடிய சட்டம். நிபந்தனைகளைப் பாருங்கள்.","Saripoye chattam kaavachchu. Sharathulu choodandi."};
        };
        return topic[i]+" "+new String[]{"Original excerpt below. For help, contact district legal aid.","క్రింద అసలు పాఠం ఉంది. జిల్లా న్యాయ సహాయం పొందండి.","मूल अंश नीचे है। जिला विधिक सहायता से संपर्क करें।","மூல உரை கீழே உள்ளது. மாவட்ட சட்ட உதவியை அணுகவும்.","Asalu paatham kinda undi. Jilla nyaya sahaayam pondandi."}[i];
    }
}
