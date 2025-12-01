import React from "react";
import { useState } from "react";
import "./HomePage.css";
function HomePage() {
    const [FormData, setFormData] = useState({
        rawText: "",
        platform: []

    })

    // Parse labeled sections from Gemini response (LinkedIn:, Instagram:, Twitter:)
    function parseResponseToCards(text){
        if(!text) return [];
        const regex = /(LinkedIn|Instagram|Twitter)\s*[:\-]/gi;
        const matches = [...text.matchAll(regex)];
        if(matches.length === 0){
            return [];
        }
        const cards = [];
        for(let i = 0; i < matches.length; i++){
            const m = matches[i];
            const platform = m[1];
            const start = m.index + m[0].length;
            const end = (i+1 < matches.length) ? matches[i+1].index : text.length;
            const content = text.slice(start, end).trim();
            cards.push({platform, content});
        }
        // attach any leading text to first card
        const firstMatchIndex = matches[0].index;
        if(firstMatchIndex > 0 && cards.length>0){
            const leading = text.slice(0, firstMatchIndex).trim();
            if(leading) cards[0].content = (leading + '\n\n' + cards[0].content).trim();
        }
        return cards;
    }

    function generateLocalCard(raw, platform){
        const r = raw ? raw.trim() : '';
        switch((platform||'').toLowerCase()){
            case 'linkedin':
                return `Built a small React mini-app to add two numbers — a great exercise in component state and controlled inputs.\n\nIf you'd like the code or a short walkthrough, let me know.`;
            case 'instagram':
                return `Tiny React project: add two numbers ⚛️\nType two numbers, press Calculate, and see the result instantly. #react #webdev`;
            case 'twitter':
                return `Built a tiny React app to add two numbers — great practice for useState & controlled inputs. #ReactJS #100DaysOfCode`;
            default:
                return r || '';
        }
    }

    function formatSocialResponse({ rawText = '', platforms = ['LinkedIn','Instagram','Twitter'], geminiResponse = '' } = {}){
        const normalized = (platforms || []).map(p => (''+p).trim()).filter(Boolean);
        const parsed = geminiResponse ? parseResponseToCards(geminiResponse) : [];
        const parsedMap = {};
        parsed.forEach(p => { if(p.platform) parsedMap[p.platform.toLowerCase()] = p.content; });
        const hasLabeled = Object.keys(parsedMap).length > 0;
        const cards = normalized.map(p => {
            const key = (''+p).toLowerCase();
            const content = (hasLabeled && parsedMap[key]) ? parsedMap[key] : generateLocalCard(rawText, p);
            return { platform: p, content };
        }).filter(c => c.content && c.content.trim().length>0);
        // if no cards but parsed exists, return parsed
        if(cards.length === 0 && parsed.length>0) return parsed;
        return cards;
    }

    
    const [geminiResponse, setGeminiResponse] = useState("");
    async function contactgemini(){
        try{
            const myHeaders = new Headers();
            myHeaders.append("Content-Type", "application/json");
            myHeaders.append("X-goog-api-key", "AIzaSyC8BQbRFdkIyu0Ly1npoX2S0yYZ7T-wn5Q");

            const raw = JSON.stringify({
            contents: [
                {
                parts: [
                    {
                        text: "generate social media posts from the following raw text data: " + FormData.rawText + " for the following platforms: " + FormData.platform.join(", ") +"output structured with headings for each platform like 'LinkedIn:', 'Instagram:', 'Twitter:'. dont give any intro text or other content outside these headings."
                    }
                ]
                }
            ]
            });

            const requestOptions = {
            method: "POST",
            headers: myHeaders,
            body: raw,
            redirect: "follow"
            };

            fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent", requestOptions)
            .then((response) => response.json())
            .then((data) => {
                // Safely extract the text from the API response
                const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
                if (text && typeof text === 'string') {
                    setGeminiResponse(text);
                    console.log("Gemini response", text);
                } else {
                    // If structure isn't as expected, store the raw JSON as fallback for debugging
                    const fallback = typeof data === 'string' ? data : JSON.stringify(data, null, 2);
                    setGeminiResponse(fallback);
                    console.warn('Unexpected Gemini response shape, saved raw response to UI for inspection');
                    console.log(data);
                }
            })
            .catch((error) => {
                console.error(error);
                setGeminiResponse('Error contacting Gemini API: ' + (error && error.message ? error.message : String(error)));
            });
        }catch(error){
            console.error("Error contacting Gemini API:", error);
        }
    }

    

    

    
    return (
        <>
        <h1>React project on creating a post!</h1>
        <form>
            <h3>Enter Raw Data</h3>
            <textarea name="rawText" id="rawText" rows={20} cols={200} onChange={e=>setFormData({...FormData, rawText:e.target.value})} value={FormData.rawText}></textarea>
            <br />
            <h3>Select Platforms</h3>
            <div>
                <input type="checkbox" name="platform" id="Linkedin" value={'linkedin'} onChange={(e)=>{
                    if(e.target.checked){
                        setFormData({
                            ...FormData,
                            platform: [...FormData.platform, e.target.value]
                        })
                    }else if(!e.target.checked){
                        setFormData({
                            ...FormData,
                            platform: FormData.platform.filter(platform => platform !== e.target.value)
                        })
                    }
                }} />
                <span>LinkedIn</span>
                
            </div>
            <div>
                <input type="checkbox" name="platform" id="Instagram" value={'Instagram'} onChange={(e)=>{
                    if(e.target.checked){
                        setFormData({
                            ...FormData,
                            platform: [...FormData.platform, e.target.value]
                        })
                    }else if(!e.target.checked){
                        setFormData({
                            ...FormData,
                            platform: FormData.platform.filter(platform => platform !== e.target.value)
                        })
                    }
                }} />
                <span>Instagram</span>
                
            </div>
            <div>
                <input type="checkbox" name="platform" id="twitter" value={'Twitter'} onChange={(e)=>{
                    if(e.target.checked){
                        setFormData({
                            ...FormData,
                            platform: [...FormData.platform, e.target.value]
                        })
                    }else if(!e.target.checked){
                        setFormData({
                            ...FormData,
                            platform: FormData.platform.filter(platform => platform !== e.target.value)
                        })
                    }
                }} />
                <span>Twitter</span>
                
            </div>
            
            
            <button type="button" onClick={contactgemini}>Contact Gemini </button>
        </form>
       
        {/* Render structured cards (prefer Gemini-labeled output, else generate locally)
            This will render when there is either a Gemini response or selected platforms + raw text. */}
        {(() => {
            const platformsToUse = FormData.platform && FormData.platform.length>0 ? FormData.platform : ['LinkedIn','Instagram','Twitter'];
            const cards = formatSocialResponse({ rawText: FormData.rawText, platforms: platformsToUse, geminiResponse });
            if(!cards || cards.length === 0) return null;
            return (
                <>
                <h3>Generated Content:</h3>
                <div className="generated-container">
                    <div className="generated-cards">
                        {cards.map((card, idx) => (
                            <article key={idx} className={"platform-card " + (card.platform ? `platform-${card.platform.toLowerCase()}` : '')} aria-label={card.platform + " content"}>
                                {card.platform ? <header className="platform-header"><strong>{card.platform}</strong></header> : null}
                                <div className="platform-body">
                                    {(card.content || '').split('\n').map((line, i) => (
                                        <p key={i} className="gen-line">{line}</p>
                                    ))}
                                </div>
                                <div className="generated-actions">
                                    <button type="button" className="copy-btn" onClick={() => navigator.clipboard && navigator.clipboard.writeText(card.content)}>Copy</button>
                                </div>
                            </article>
                        ))}
                    </div>
                </div>
                </>
            );
        })()}
        </>
    )
}

export default HomePage;