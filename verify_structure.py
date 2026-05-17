
import requests
import json
import os

# Configuration
API_URL = "http://localhost:8080/api/llm/analyze"
IMAGE_PATH = "/Users/govindthakur/.gemini/antigravity/brain/278a4cb9-84c4-44c0-be7c-3f47a8405ad8/uploaded_media_1770128816848.png"

def test_structure():
    print(f"Testing API at {API_URL}")
    print(f"Using image: {IMAGE_PATH}")

    if not os.path.exists(IMAGE_PATH):
        print("Error: Image file not found.")
        return

    # Mock data matches what frontend sends
    payload = {
        'user_data': json.dumps({
            "id": "test_user_123",
            "name": "Test User",
            "email": "test@example.com",
            "gender": "male",
            "dateOfBirth": "1990-01-01"
        }),
        'analysis_result': json.dumps({
            "individual_responses": [{"question_title": "Q1", "selected_option_text": "Option A"} for _ in range(5)], # Minimal mock
            "left_percentage": 60,
            "right_percentage": 40,
            "dominance": "Left Brain"
        }),
        'provider': 'openai'
    }

    files = {
        'handwriting_image': open(IMAGE_PATH, 'rb')
    }

    try:
        response = requests.post(API_URL, data=payload, files=files)
        print(f"Status Code: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print("\nResponse Keys:", data.keys())
            
            if 'cards_data' in data:
                cards_data = data['cards_data']
                print("\ncards_data type:", type(cards_data))
                if isinstance(cards_data, dict):
                    print("cards_data keys:", cards_data.keys())
                    
                    required_keys = ['personality_card', 'character_card', 'growth_card']
                    missing = [k for k in required_keys if k not in cards_data]
                    
                    if not missing:
                        print("\n✅ SUCCESS: All 3 nested cards found!")
                    else:
                        print(f"\n❌ FAILURE: Missing keys in cards_data: {missing}")
                        print("Actual content:", json.dumps(cards_data, indent=2)[:500] + "...")
                else:
                    print("\n❌ FAILURE: cards_data is not a dict")
            else:
                print("\n❌ FAILURE: cards_data not found in response")
        else:
            print("Error Response:", response.text)
            
    except Exception as e:
        print(f"Exception: {e}")

if __name__ == "__main__":
    test_structure()
