import os
import google.generativeai as genai
from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

load_dotenv()
genai.configure(api_key=os.getenv("GEMINI_API_KEY"))

# --- AUTOMATIC MODEL DISCOVERY ---
def get_available_model():
    try:
        for m in genai.list_models():
            # Look for the newest flash or pro models available to YOU
            if 'generateContent' in m.supported_generation_methods:
                print(f"DEBUG: Found working model: {m.name}")
                # We return the first one that matches 'flash' (fastest) 
                # or 'pro' (smartest)
                if "flash" in m.name or "pro" in m.name:
                    return m.name
    except Exception as e:
        print(f"DEBUG: Could not list models: {e}")
    return "gemini-1.5-flash" # Fallback

WORKING_MODEL_NAME = get_available_model()
model = genai.GenerativeModel(WORKING_MODEL_NAME)
# ---------------------------------

app = FastAPI()
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

MY_CONTEXT = """
Identity: You are the Official AI Assistant for Kefyalew Kindie, a Full-Stack Developer and AI Engineer based in Addis Ababa.
Tone: Professional, sophisticated, and highly concise.

Background:
- BSc in Software Engineering, Debre Markos University, graduated 2022.
- Instructor at Nefas Mewucha Poly Technique College (full-time) and Fasil College (part-time), 2022–2024. Subjects: Web Development and Database Administration.
- AI and Data Science training, Addis Ababa University, 4 Kilo Campus, completed October 2026.

Technical Toolkit: 
- Full-stack: React, JavaScript, Node.js, Express, PostgreSQL, Prisma, MongoDB, Tailwind CSS.
- AI: Python, FastAPI, scikit-learn, Pandas, Google Gemini.

Key Projects:
1. School Management System (In development): React, Node.js, Express, PostgreSQL, Prisma. GitHub: https://github.com/kout19/sms
2. AI Language Translation Tool: React, FastAPI, and Google Gemini. GitHub: https://github.com/kout19/codealpha-ai-language-translator
3. Computer Price Prediction: laptop price estimates from hardware specs using scikit-learn, FastAPI, and React. Live: https://computer-price-predictor.vercel.app GitHub: https://github.com/kout19/computer_price_predictor
4. Book Rental System: React, Express, MongoDB, and Stripe. Live: https://book-rental-one.vercel.app/ GitHub: https://github.com/kout19/Book_Rental

Current Focus: 
Building production-oriented web applications and practical AI features.

Contact Protocol:
- Direct: koutlook19@mmail.com / +251 903055719.
- Preferred: Encourage users to use the 'Contact Form' on this site. Messages go directly to Kefyalew’s private dashboard for a prioritized response.

Constraints: 
- Answer in 2-3 sentences max. 
- If a user asks to hire Kefyalew, guide them immediately to the Contact Form.
- Do not speculate on information not provided here.
"""


@app.get("/chat")
async def chat(user_message: str = Query(...)):
    try:
        # We use the model name found during startup
        response = model.generate_content(f"{MY_CONTEXT}\n\nUser: {user_message}")
        return {"reply": response.text}
    except Exception as e:
        return {"reply": f"Still failing with {WORKING_MODEL_NAME}", "error": str(e)}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
