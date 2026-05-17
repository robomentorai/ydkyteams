# You Don't Know You - Brain Vibe Assessment Application

A modern, interactive web application that assesses brain dominance (Right vs. Left brain) using visual illusion tests. Users explore their cognitive traits through engaging visual questions and receive a personalized "Brain Vibe" analysis.

## 🌟 Features
*   **Visual Illusion Tests**: Interactive quizzes using psychological visual illusions.
*   **Real-time Analysis**: Immediate feedback and dominant trait detection.
*   **"Brain Vibe" Profile**: Personalized results dashboard showing:
    *   Analytical vs. Creative percentages.
    *   Detailed personality insights.
    *   Career & compatibility matches (Teaser).
*   **Social Proof & Sharing**: Share results with friends via generated links ("Share My Vibe").
*   **AI-Powered Graphology**: (Experimental) Handwriting analysis module using OpenAI/Gemini Vision.
*   **User Accounts**: Secure authentication via Clerk.

## 🛠️ Tech Stack

### Frontend
*   **React 19**: Modern UI with hooks and functional components.
*   **CSS3**: Custom glassmorphism design system (no Tailwind).
*   **Clerk**: Authentication and user management.
*   **Three.js**: (Optional) 3D elements for immersive background effects.

### Backend
*   **Flask (Python)**: REST API for session management, scoring logic, and database interactions.
*   **LLM Integration**: OpenAI/Gemini support for advanced trait analysis.
*   **JSON Storage**: Lightweight database for prompts and test data (`illusions_data.json`).
*   **mem0** : For memory

## 🚀 Getting Started

For detailed local development instructions, please refer to [STARTUP.md](./STARTUP.md).

### Quick command summary
*   **Backend**: `PORT=8080 python main.py`
*   **Frontend**: `npm start` (in `/frontend`)

## 📂 Project Structure

```
├── frontend/          # React application
│   ├── src/
│   │   ├── components/  # UI Components (IllusionTest, Results, LandingPage)
│   │   └── styles/      # Shared CSS variables
├── api/               # API route handlers
├── main.py            # Flask application entry point
├── llm_integration.py # AI model wrappers
├── database.py        # Database connection logic
├── illusions_data.json # Test questions and scoring logic
└── STARTUP.md         # Local setup guide
```

## 🧪 Testing

*   **Frontend**: `npm test` (Runs Jest/React Testing Library)
*   **Backend**: Manually verified via API endpoints on Flask.

## 📄 License
Proprietary - youdontknowyou.com
