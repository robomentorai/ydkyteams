
import sys
import os
import logging

# Set up logging to console
logging.basicConfig(level=logging.INFO)

# Add current directory to path so we can import main
sys.path.append(os.getcwd())

from main import validate_and_correct_card, VALID_PERSONAS, VALID_AGE_GROUPS, DEFAULT_PERSONAS

def test_validation():
    print("🧪 Starting Theme Validation Logic Test...\n")
    
    # Test Case 1: Valid Data (Should not change)
    print("Test 1: Valid Data")
    valid_card = {
        "ageGroup": "teens",
        "persona": "visionary"
    }
    corrected, modified = validate_and_correct_card('personality', valid_card.copy())
    if not modified and corrected == valid_card:
        print("✅ Passed: Valid data remained unchanged.")
    else:
        print(f"❌ Failed: Valid data was modified. Result: {corrected}")
    print("-" * 30)

    # Test Case 2: Invalid Age Group (Should default to 'youngAdults')
    print("Test 2: Invalid Age Group")
    invalid_age = {
        "ageGroup": "toddlers", # Invalid
        "persona": "visionary"
    }
    corrected, modified = validate_and_correct_card('personality', invalid_age.copy())
    if modified and corrected['ageGroup'] == 'youngAdults':
        print(f"✅ Passed: Invalid ageGroup 'toddlers' -> '{corrected['ageGroup']}'")
    else:
        print(f"❌ Failed: Age group validation failed. Result: {corrected}")
    print("-" * 30)

    # Test Case 3: Invalid Persona for Personality Card (Should default to 'analyst')
    print("Test 3: Invalid Persona (Personality)")
    invalid_persona = {
        "ageGroup": "teens",
        "persona": "space_cadet" # Invalid
    }
    corrected, modified = validate_and_correct_card('personality', invalid_persona.copy())
    if modified and corrected['persona'] == 'analyst':
        print(f"✅ Passed: Invalid persona 'space_cadet' -> '{corrected['persona']}'")
    else:
        print(f"❌ Failed: Persona validation failed. Result: {corrected}")
    print("-" * 30)

    # Test Case 4: Invalid Persona for Character Card (Should default to 'balancedAmbivert')
    print("Test 4: Invalid Persona (Character)")
    invalid_char_persona = {
        "ageGroup": "teens",
        "persona": "angry_hulk" # Invalid
    }
    corrected, modified = validate_and_correct_card('character', invalid_char_persona.copy())
    if modified and corrected['persona'] == 'balancedAmbivert':
        print(f"✅ Passed: Invalid persona 'angry_hulk' -> '{corrected['persona']}'")
    else:
        print(f"❌ Failed: Character persona validation failed. Result: {corrected}")
    print("-" * 30)

    print("\n🎉 All tests completed.")

if __name__ == "__main__":
    test_validation()
