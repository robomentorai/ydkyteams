"""
Mind Quest - Brain Dominance Assessment Application
A Flask application that serves brain dominance tests using visual illusions
"""

from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
from werkzeug.utils import secure_filename
import os
import uuid
import random
import json
import re
import logging
import threading
from datetime import datetime, timedelta
from dotenv import load_dotenv

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)
from database import Database
from llm_integration import HandwritingAnalyzer, CharacterCardGenerator, get_available_providers, validate_provider_config, extract_json_string
from prompt_manager import PromptManager, get_default_prompts
import coach_service

# Load environment variables
load_dotenv()

# Debug: Check if API keys are loaded
print(f"DEBUG - OPENAI_API_KEY loaded: {'Yes' if os.getenv('OPENAI_API_KEY') else 'No'}")
print(f"DEBUG - OPENAI_VISION_MODEL loaded: {os.getenv('OPENAI_VISION_MODEL')}")
print(f"DEBUG - OPENAI_TEXT_MODEL loaded: {os.getenv('OPENAI_TEXT_MODEL')}")
print(f"DEBUG - LLM_PROVIDER loaded: {os.getenv('LLM_PROVIDER')}")
if os.getenv('OPENAI_API_KEY'):
    print(f"DEBUG - OpenAI key starts with: {os.getenv('OPENAI_API_KEY')[:10]}...")
else:
    print("DEBUG - No OpenAI API key found in environment")

# Initialize Flask app
app = Flask(__name__, static_folder='frontend/build', static_url_path='/')
CORS(app)

# File upload configuration
# File upload configuration
# Use /tmp for Vercel/Serverless environments, otherwise local 'uploads' folder
if os.environ.get('VERCEL') or os.environ.get('RAILWAY_ENVIRONMENT'):
    app.config['UPLOAD_FOLDER'] = '/tmp'
else:
    app.config['UPLOAD_FOLDER'] = 'uploads'
    # Ensure upload directory exists locally
    os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)
    
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max file size
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg'}

# Initialize database
user_db = Database()

# Initialize prompt manager
prompt_manager = PromptManager()



# ==========================================
# CONSTANTS & VALIDATION
# ==========================================

VALID_AGE_GROUPS = {'kids', 'teens', 'youngAdults', 'mature'}

VALID_PERSONAS = {
    'personality': {'analyst', 'empath', 'visionary', 'guardian', 'explorer'},
    'character': {'highEnergyExtrovert', 'balancedAmbivert', 'reflectiveIntrovert', 'dynamicCreative', 'steadyReliable'},
    'growth': {'thinker', 'creator', 'leader', 'helper', 'doer'}
}

DEFAULT_PERSONAS = {
    'personality': 'analyst',
    'character': 'balancedAmbivert',
    'growth': 'thinker'
}

def validate_and_correct_card(card_type, card_content):
    """
    Validates card content against allowed enums and applies defaults if necessary.
    Returns (corrected_content, was_modified)
    """
    modified = False
    
    # 1. Validate Age Group
    if 'ageGroup' in card_content:
        if card_content['ageGroup'] not in VALID_AGE_GROUPS:
            logger.warning(f"Invalid ageGroup '{card_content['ageGroup']}' for {card_type}. Defaulting to 'youngAdults'.")
            card_content['ageGroup'] = 'youngAdults'
            modified = True
            
    # 2. Validate Persona
    if 'persona' in card_content and card_type in VALID_PERSONAS:
        if card_content['persona'] not in VALID_PERSONAS[card_type]:
            default_persona = DEFAULT_PERSONAS.get(card_type)
            logger.warning(f"Invalid persona '{card_content['persona']}' for {card_type}. Defaulting to '{default_persona}'.")
            card_content['persona'] = default_persona
            modified = True
            
    return card_content, modified

def load_test_questions():
    """Load brain dominance test questions from JSON file"""
    try:
        # Use absolute path based on this file's location for serverless compatibility
        base_dir = os.path.dirname(os.path.abspath(__file__))
        json_path = os.path.join(base_dir, 'illusions_data.json')
        with open(json_path, 'r') as file:
            illusion_data = json.load(file)
            formatted_questions = []
            
            for question_index, illusion in enumerate(illusion_data['illusions']):
                formatted_question = {
                    'id': f"question_{question_index + 1}",
                    'title': illusion['name'],
                    'question': illusion['question'],
                    'image_url': illusion['path'],
                    'scoring_weight': illusion.get('weight', 1.0),
                    'answer_options': []
                }
                
                # Format answer options
                for option_index, option in enumerate(illusion['options']):
                    formatted_option = {
                        'id': chr(65 + option_index),  # A, B, C, D
                        'text': option['text'],
                        'brain_dominance_type': option['implication'],
                        'score_value': option['score'],
                        'personality_traits': option['potential_traits']
                    }
                    formatted_question['answer_options'].append(formatted_option)
                
                formatted_questions.append(formatted_question)
            
            return formatted_questions
            
    except Exception as error:
        print(f"Error loading test questions: {error}")
        return []

# Load test questions at startup
TEST_QUESTIONS = load_test_questions()

# Test Session Management
def create_test_session(referrer_id=None):
    """Create a new brain dominance test session with randomized questions"""
    session_id = str(uuid.uuid4())
    
    # Randomize question selection and order
    available_questions = TEST_QUESTIONS.copy()
    random.shuffle(available_questions)
    
    # Select 3-5 random questions
    question_count = random.randint(3, min(5, len(available_questions)))
    selected_questions = available_questions[:question_count]
    
    session_data = {
        'session_id': session_id,
        'created_at': datetime.now().isoformat(),
        'questions': selected_questions,
        'current_question_index': 0,
        'user_responses': [],
        'is_completed': False,
        'total_questions': question_count,
        'referrer_id': referrer_id  # Store referrer if present
    }
    
    # Store session in database (persistent)
    if not user_db.create_active_session(session_id, session_data):
        raise Exception("Failed to create session in database")
    
    return session_data

def get_test_session(session_id):
    """Retrieve test session by ID from database"""
    return user_db.get_active_session(session_id)

def cleanup_expired_test_sessions():
    """Remove test sessions older than timeout period"""
    # In a production environment, this should be a scheduled task (CRON)
    # or a background job rather than running on request.
    # For now, we will rely on database retention policies or manual cleanup.
    pass
def record_test_response(session_id, question_id, selected_option_id, 
                        brain_dominance_type, score_value, personality_traits, scoring_weight,
                        question_details=None, selected_option_details=None):
    """Record user's response to a test question with detailed context"""
    session = user_db.get_active_session(session_id)
    if not session:
        return None
    
    response_data = {
        'question_id': question_id,
        'selected_option_id': selected_option_id,
        'selected_option_text': selected_option_details.get('text', '') if selected_option_details else '',
        'brain_dominance_type': brain_dominance_type,
        'score_value': score_value,
        'scoring_weight': scoring_weight,
        'personality_traits': personality_traits,
        'answered_at': datetime.now().isoformat()
    }
    
    # Add question context if available
    if question_details:
        response_data.update({
            'question_title': question_details.get('title', ''),
            'question_text': question_details.get('question', ''),
            'question_image_url': question_details.get('image_url', '')
        })
    
    # Add all available options for context
    if question_details and 'answer_options' in question_details:
        response_data['available_options'] = [
            {
                'id': option['id'],
                'text': option['text'],
                'brain_type': option['brain_dominance_type']
            } for option in question_details['answer_options']
        ]
    
    session['user_responses'].append(response_data)
    session['current_question_index'] += 1
    
    # Mark session as completed if all questions answered
    if session['current_question_index'] >= session['total_questions']:
        session['is_completed'] = True
    
    # Update session in database
    user_db.update_active_session(session_id, session)
        
    return session

# Brain Dominance Analysis
def calculate_brain_dominance_results(user_responses):
    """
    Calculate brain dominance percentages and insights from user responses
    Uses weighted scoring algorithm for accurate assessment
    """
    if not user_responses:
        return {'error': 'No test responses provided'}
    
    left_brain_score = 0.0
    right_brain_score = 0.0
    collected_personality_traits = []
    
    # Process each user response with weighted scoring
    for response in user_responses:
        brain_type = response.get('brain_dominance_type', 'neutral')
        base_score = response.get('score_value', 0)
        weight_multiplier = response.get('scoring_weight', 1.0)
        traits = response.get('personality_traits', [])
        
        # Collect personality traits for analysis
        collected_personality_traits.extend(traits)
        
        # Apply weighted scoring algorithm
        weighted_score = base_score * weight_multiplier
        
        if brain_type == "left-brain":
            left_brain_score += weighted_score
        elif brain_type == "right-brain":
            right_brain_score += weighted_score
        elif brain_type == "balanced":
            # Split balanced scores equally between left and right
            left_brain_score += weighted_score / 2
            right_brain_score += weighted_score / 2
        # Skip neutral responses (contribute 0 to scoring)
    
    # Calculate brain dominance percentages
    total_score = left_brain_score + right_brain_score
    if total_score > 0:
        left_brain_percentage = round((left_brain_score / total_score) * 100, 1)
        right_brain_percentage = round((right_brain_score / total_score) * 100, 1)
    else:
        left_brain_percentage = right_brain_percentage = 50.0
    
    # Determine dominance category and type
    percentage_difference = abs(left_brain_percentage - right_brain_percentage)
    
    if percentage_difference < 10:
        dominance_label = "Balanced Thinker"
        dominance_category = "balanced"
    elif left_brain_percentage > right_brain_percentage:
        dominance_label = "Left-Brain Leaning"
        dominance_category = "left"
    else:
        dominance_label = "Right-Brain Leaning"
        dominance_category = "right"
    
    # Calculate dominance strength
    dominance_strength = max(left_brain_percentage, right_brain_percentage) if dominance_category != "balanced" else 50
    
    # Analyze personality traits and generate insights
    trait_analysis = analyze_personality_traits(collected_personality_traits)
    personality_insights = generate_personality_insights(
        dominance_category, left_brain_percentage, right_brain_percentage, trait_analysis
    )
    
    # Return comprehensive brain dominance analysis results
    return {
        # Core percentages
        "left_percent": left_brain_percentage,
        "right_percent": right_brain_percentage,
        "dominance": dominance_label,
        
        # Frontend compatibility fields
        "left_percentage": int(left_brain_percentage),
        "right_percentage": int(right_brain_percentage), 
        "dominant_side": dominance_category,
        "dominance_strength": dominance_strength,
        
        # Analysis metadata
        "total_responses": len(user_responses),
        "raw_scoring_data": {
            "left_brain_score": left_brain_score,
            "right_brain_score": right_brain_score,
            "total_score": total_score
        },
        
        # Individual question responses - NEW
        "individual_responses": user_responses,
        
        # Personality insights
        "trait_analysis": trait_analysis,
        "insights": personality_insights
    }

def analyze_personality_traits(collected_personality_traits):
    """
    Analyze personality trait frequency and patterns from user responses
    Returns top traits and statistical analysis for personality insights
    """
    if not collected_personality_traits:
        return {'top_traits': [], 'trait_counts': {}, 'total_trait_mentions': 0}
    
    # Count trait frequency (excluding 'neutral' responses)
    trait_frequency = {}
    for trait in collected_personality_traits:
        if trait and trait != 'neutral':
            trait_frequency[trait] = trait_frequency.get(trait, 0) + 1
    
    # Sort traits by frequency (most common first)
    sorted_trait_pairs = sorted(trait_frequency.items(), key=lambda x: x[1], reverse=True)
    top_personality_traits = [trait for trait, count in sorted_trait_pairs[:5]]
    
    return {
        'top_traits': top_personality_traits,
        'trait_counts': trait_frequency,
        'total_trait_mentions': len([trait for trait in collected_personality_traits if trait and trait != 'neutral'])
    }

def generate_personality_insights(dominance_category, left_brain_percentage, right_brain_percentage, trait_analysis):
    """
    Generate comprehensive personality insights based on brain dominance analysis
    Creates personalized descriptions, strengths, and recommendations
    """
    
    # Personality profiles based on brain dominance analysis
    personality_profiles = {
        'left': {
            'title': 'Left-Brain Leaning',
            'description': 'You tend toward analytical and logical thinking patterns.',
            'core_strengths': ['Logical reasoning', 'Analytical thinking', 'Detail-oriented', 'Systematic approach'],
            'suitable_careers': ['AI/ML Engineer', 'Neurosurgeon', 'Robotics Architect', 'Quantitative Analyst', 'Space Systems Engineer']
        },
        'right': {
            'title': 'Right-Brain Leaning', 
            'description': 'You tend toward creative and intuitive thinking patterns.',
            'core_strengths': ['Creative thinking', 'Intuitive insights', 'Holistic view', 'Artistic abilities'],
            'suitable_careers': ['Creative Director', 'UX Designer', 'Content Creator', 'Tech Startup Founder', 'Climate Innovator']
        },
        'balanced': {
            'title': 'Balanced Thinker',
            'description': 'You effectively combine both analytical and creative thinking approaches.',
            'core_strengths': ['Versatile thinking', 'Adaptable approach', 'Well-rounded perspective', 'Integrated problem-solving'],
            'suitable_careers': ['AI Product Manager', 'Biotech Entrepreneur', 'Sports Medicine Specialist', 'Game Designer', 'ER Physician']
        }
    }
    
    personality_profile = personality_profiles.get(dominance_category, personality_profiles['balanced'])
    
    # Extract top personality traits for personalization
    top_traits = trait_analysis.get('top_traits', [])
    trait_summary = ', '.join(top_traits[:3]) if top_traits else 'varied traits'
    
    # Calculate dominance strength percentage
    dominance_strength = max(left_brain_percentage, right_brain_percentage) if dominance_category != 'balanced' else 50
    
    # Generate strength description based on dominance type
    if dominance_category == 'balanced':
        strength_description = f"You maintain balanced thinking ({left_brain_percentage}% left, {right_brain_percentage}% right)"
    else:
        strength_description = f"You show {dominance_strength}% {dominance_category}-brain preference"
    
    # Generate personalized recommendations
    personal_recommendations = generate_development_recommendations(dominance_category, left_brain_percentage, right_brain_percentage)
    
    return {
        'title': personality_profile['title'],
        'primary_description': personality_profile['description'], 
        'strength_description': strength_description,
        'trait_summary': f"Key traits: {trait_summary}",
        'top_traits': top_traits,
        'core_strengths': personality_profile['core_strengths'],
        'career_matches': personality_profile['suitable_careers'],
        'percentages_summary': f"Left: {left_brain_percentage}%, Right: {right_brain_percentage}%",
        'recommendations': personal_recommendations
    }

def generate_development_recommendations(dominance_category, left_brain_percentage, right_brain_percentage):
    """
    Generate personalized development recommendations based on brain dominance analysis
    Provides actionable suggestions for cognitive skill enhancement
    """
    development_recommendations = []
    
    if dominance_category == 'left':
        development_recommendations.append("Try creative activities like art, music, or brainstorming to develop right-brain skills")
        development_recommendations.append("Practice seeing the big picture before diving into details")
        development_recommendations.append("Engage in intuitive decision-making exercises")
    elif dominance_category == 'right':
        development_recommendations.append("Practice logical exercises like puzzles, analysis, or structured planning")
        development_recommendations.append("Try breaking down creative ideas into step-by-step processes")
        development_recommendations.append("Focus on developing systematic thinking patterns")
    else:  # balanced
        development_recommendations.append("Your balanced thinking is valuable - leverage it in complex problem-solving")
        development_recommendations.append("Consider roles that benefit from both analytical and creative skills")
        development_recommendations.append("Maintain your cognitive flexibility through diverse mental exercises")
    
    return development_recommendations

# FRONTEND ROUTES - Serve React App (only in non-Vercel environments)
# In Vercel, static files are served by the CDN directly
if not os.environ.get('VERCEL'):
    @app.route('/')
    def serve_react():
        """Serve the React frontend"""
        return send_from_directory(app.static_folder, 'index.html')

    @app.route('/<path:path>')
    def serve_static(path):
        """Serve static files or React app"""
        if path.startswith('api/'):
            # This should not happen, but just in case
            return jsonify({'error': 'API route not found'}), 404
        
        # Try to serve static file first
        try:
            return send_from_directory(app.static_folder, path)
        except:
            # If file not found, serve React app (for client-side routing)
            return send_from_directory(app.static_folder, 'index.html')

# API ROUTES - All your existing API endpoints
@app.route('/api/')
def api_home():
    """API Health check endpoint"""
    return jsonify({
        'message': 'Brain Traits Collector API',
        'status': 'running',
        'version': '1.0.0',
        'environment': 'vercel' if os.environ.get('VERCEL') else 'local'
    })

@app.route('/api/session/create', methods=['POST'])
def create_new_test_session():
    """Create a new brain dominance test session with randomized questions"""
    try:
        data = request.json or {}
        referrer_id = data.get('referrer_id')
        
        session_data = create_test_session(referrer_id)
        
        # Optimization: Return first question immediately to avoid 2nd Request
        first_question = session_data['questions'][0]
        
        return jsonify({
            'success': True,
            'session': {
                'id': session_data['session_id'],
                'total_questions': session_data['total_questions'],
                'created_at': session_data['created_at']
            },
            # Bundle first question data
            'question': first_question,
            'progress': {
                'current': 1,
                'total': session_data['total_questions'],
                'percentage': round((1 / session_data['total_questions']) * 100)
            }
        })
        
    except Exception as error:
        return jsonify({'error': f'Session creation failed: {str(error)}'}), 500

@app.route('/api/session/<session_id>/question', methods=['GET'])
def get_current_test_question(session_id):
    """Get current question for active test session"""
    session = get_test_session(session_id)
    
    if not session:
        return jsonify({'error': 'Session not found'}), 404
    
    if session['is_completed']:
        return jsonify({'error': 'Session already completed'}), 400
    
    current_question_index = session['current_question_index']
    
    if current_question_index >= len(session['questions']):
        return jsonify({'error': 'No more questions available'}), 400
    
    current_question = session['questions'][current_question_index]
    
    return jsonify({
        'success': True,
        'question': current_question,
        'progress': {
            'current': current_question_index + 1,
            'total': session['total_questions'],
            'percentage': round(((current_question_index + 1) / session['total_questions']) * 100)
        }
    })

@app.route('/api/session/<session_id>/answer', methods=['POST'])
def submit_test_answer(session_id):
    """Submit user's answer for current test question"""
    try:
        session = get_test_session(session_id)
        
        if not session:
            return jsonify({'error': 'Session not found'}), 404
        
        if session['is_completed']:
            return jsonify({'error': 'Session already completed'}), 400
        
        request_data = request.get_json()
        
        if not request_data or 'option_id' not in request_data:
            return jsonify({'error': 'Missing option_id in request'}), 400
        
        current_question_index = session['current_question_index']
        current_question = session['questions'][current_question_index]
        
        # Find the selected option to extract scoring data
        selected_answer_option = None
        for answer_option in current_question['answer_options']:
            if answer_option['id'] == request_data['option_id']:
                selected_answer_option = answer_option
                break
        
        if not selected_answer_option:
            return jsonify({'error': 'Invalid option selected'}), 400
        
        # Record user response with comprehensive scoring data
        updated_session = record_test_response(
            session_id,
            current_question['id'],
            request_data['option_id'],
            selected_answer_option['brain_dominance_type'],
            selected_answer_option['score_value'],
            selected_answer_option['personality_traits'],
            current_question['scoring_weight'],
            question_details=current_question,
            selected_option_details=selected_answer_option
        )
        
        if not updated_session:
            return jsonify({'error': 'Failed to update session'}), 500
        
        response_data = {
            'success': True,
            'question_answered': current_question_index + 1,
            'total_questions': updated_session['total_questions'],
            'session_completed': updated_session['is_completed']
        }
        
        # If session is completed, calculate and include brain dominance analysis
        if updated_session['is_completed']:
            user_responses = [{
                'brain_dominance_type': response['brain_dominance_type'],
                'score_value': response['score_value'],
                'scoring_weight': response['scoring_weight'],
                'personality_traits': response['personality_traits']
            } for response in updated_session['user_responses']]
            
            brain_dominance_analysis = calculate_brain_dominance_results(user_responses)
            response_data['analysis'] = brain_dominance_analysis
        
        return jsonify(response_data)
        
    except Exception as error:
        return jsonify({'error': f'Answer submission failed: {str(error)}'}), 500

# USER AUTHENTICATION ROUTES

@app.route('/api/users/login', methods=['POST'])
def authenticate_user_login():
    """Authenticate user login with email and password credentials"""
    try:
        login_data = request.get_json()
        
        # Validate required authentication fields
        if not login_data.get('email') or not login_data.get('password'):
            return jsonify({'error': 'Email and password are required'}), 400
        
        # Verify user credentials through database
        authentication_result = user_db.verify_password(login_data['email'], login_data['password'], login_data.get('clerk_id'), login_data.get('image_url'))
        
        if authentication_result['success']:
            return jsonify({
                'success': True,
                'message': 'Login successful',
                'user': authentication_result['user']
            })
        else:
            return jsonify({'error': authentication_result['error']}), 401
            
    except Exception as error:
        return jsonify({'error': f'Login failed: {str(error)}'}), 500

@app.route('/api/users/register', methods=['POST'])
def register_new_user():
    """Register a new user account with validation"""
    try:
        registration_data = request.get_json()
        
        # Validate all required registration fields
        required_registration_fields = ['name', 'email', 'occupation', 'ageRange', 'zodiacSign', 'password', 'confirmPassword']
        for field in required_registration_fields:
            if not registration_data.get(field):
                return jsonify({'error': f'{field} is required'}), 400
        
        # Validate password confirmation match
        if registration_data['password'] != registration_data['confirmPassword']:
            return jsonify({'error': 'Passwords do not match'}), 400
        
        # Validate password strength requirements
        if len(registration_data['password']) < 6:
            return jsonify({'error': 'Password must be at least 6 characters'}), 400
        
        # Validate email format using regex
        email_format_pattern = r'^[^\s@]+@[^\s@]+\.[^\s@]+$'
        if not re.match(email_format_pattern, registration_data['email']):
            return jsonify({'error': 'Invalid email format'}), 400
        
        # Create new user account in database
        user_creation_result = user_db.create_user(
            name=registration_data['name'].strip(),
            email=registration_data['email'].strip(),
            occupation=registration_data['occupation'].strip(),
            age_range=registration_data['ageRange'],
            zodiac_sign=registration_data['zodiacSign'],
            password=registration_data['password'],
            clerk_id=registration_data.get('clerk_id'),
            image_url=registration_data.get('image_url')
        )
        
        if user_creation_result['success']:
            return jsonify({
                'success': True,
                'message': 'Registration successful',
                'user': user_creation_result['user']
            })
        else:
            return jsonify({'error': user_creation_result['error']}), 400
            
    except Exception as error:
        return jsonify({'error': f'Registration failed: {str(error)}'}), 500

@app.route('/api/users/stats', methods=['GET'])
def get_user_statistics():
    """Get application user statistics and metrics"""
    try:
        stats_result = user_db.get_user_stats()
        if stats_result['success']:
            return jsonify({
                'success': True,
                'stats': stats_result['stats']
            })
        else:
            return jsonify({'error': stats_result['error']}), 500
    except Exception as error:
        return jsonify({'error': f'Failed to get stats: {str(error)}'}), 500

@app.route('/api/users/<user_id>', methods=['DELETE'])
def delete_user_endpoint(user_id):
    """Delete a user account and all associated data"""
    try:
        data = request.get_json() or {}
        clerk_id = data.get('clerk_id')
        
        result = user_db.delete_user(user_id, clerk_id)
        if result['success']:
            return jsonify(result)
        return jsonify(result), 500
    except Exception as error:
        return jsonify({'success': False, 'error': str(error)}), 500

# FRIEND INVITATION ROUTES

@app.route('/api/share/card/<card_id>', methods=['GET'])
def get_shared_card(card_id):
    """Get a shared character card by ID"""
    try:
        result = user_db.get_public_card(card_id)
        if result['success']:
            return jsonify(result)
        else:
            return jsonify({'success': False, 'error': result.get('error', 'Card not found')}), 404
    except Exception as e:
        logger.error(f"Error fetching shared card: {e}")
        return jsonify({'success': False, 'error': 'Internal server error'}), 500

@app.route('/api/user/card', methods=['GET'])
def get_user_card():
    """Get the latest character card for the logged-in user"""
    try:
        # We need the user_id. In this app, it seems passed via query or body usually?
        # App.jsx uses specific endpoints. Let's look at how auth is handled.
        # It seems there's no global request.user context set up in this snippet.
        # We'll rely on query param 'userId' for now as seen in other endpoints or header.
        # Wait, other endpoints use `request.json` or similar. usage of `currentUser?.id` in frontend suggests we can pass it.
        # But for GET, query param is best.
        
        user_id = request.args.get('userId')
        if not user_id:
             return jsonify({'success': False, 'error': 'User ID required'}), 400

        clerk_id = request.args.get('clerk_id')
        result = user_db.get_character_card(user_id, clerk_id=clerk_id)
        if result['success']:
             stored_card = result['card']
             if stored_card.get('card_html'):
                 try:
                     parsed_data = json.loads(stored_card['card_html'])
                     # Inject parsed object as card_data
                     result['card']['card_data'] = parsed_data
                 except Exception as parse_e:
                     logger.error(f"Failed to parse stored card JSON for user {user_id}: {parse_e}")
             return jsonify(result)
        else:
             return jsonify({'success': False, 'error': result.get('error', 'Card not found')}), 404
             
    except Exception as e:
        logger.error(f"Error fetching user card: {e}")
        return jsonify({'success': False, 'error': 'Internal server error'}), 500

    except Exception as e:
        logger.error(f"Error fetching user card: {e}")
        return jsonify({'success': False, 'error': 'Internal server error'}), 500

@app.route('/api/user/save-analysis', methods=['POST'])
def save_user_analysis():
    """Save the initial analysis result for a newly registered user"""
    try:
        data = request.get_json()
        user_id = data.get('user_id')
        analysis_data = data.get('analysis_data')
        
        if not user_id or not analysis_data:
            return jsonify({'success': False, 'error': 'User ID and analysis_data required'}), 400
            
        # We store initial analysis in user_sessions since it's the test result
        session_id = data.get('session_id', str(uuid.uuid4()))
        result = user_db.save_user_session(user_id, session_id, json.dumps(analysis_data))
        
        if result['success']:
            return jsonify({'success': True, 'message': 'Analysis saved successfully'})
        else:
            return jsonify({'success': False, 'error': result.get('error', 'Failed to save analysis')}), 500
            
    except Exception as e:
        logger.error(f"Error saving user analysis: {e}")
        return jsonify({'success': False, 'error': 'Internal server error'}), 500

@app.route('/api/user/analysis', methods=['GET'])
def get_initial_user_analysis():
    """Get the saved initial analysis for a user"""
    try:
        user_id = request.args.get('userId')
        if not user_id:
             return jsonify({'success': False, 'error': 'User ID required'}), 400

        result = user_db.get_latest_user_session(user_id)
        if result['success']:
            try:
                # Need to parse it since it's stored as text
                analysis_data = json.loads(result['session']['results'])
                return jsonify({'success': True, 'analysis': analysis_data})
            except:
                return jsonify({'success': True, 'analysis': result['session']['results']})
        else:
             return jsonify({'success': False, 'error': result.get('error', 'Analysis not found')}), 404
             
    except Exception as e:
        logger.error(f"Error fetching user analysis: {e}")
        return jsonify({'success': False, 'error': 'Internal server error'}), 500

@app.route('/api/user/reset', methods=['POST'])
def reset_user_progress():
    """Reset user analysis data to allow retaking the test"""
    try:
        data = request.get_json()
        user_id = data.get('user_id')
        
        if not user_id:
            return jsonify({'success': False, 'error': 'User ID required'}), 400
            
        result = user_db.reset_user_data(user_id)
        
        if result['success']:
            return jsonify(result)
        else:
            return jsonify(result), 500
            
    except Exception as e:
        logger.error(f"Error resetting user data: {e}")
        return jsonify({'success': False, 'error': 'Internal server error'}), 500

@app.route('/api/invites/active/<user_id>', methods=['GET'])
def get_active_invite(user_id):
    """Return the most recent pending invite for this user, if any."""
    try:
        res = user_db.client.table('invites') \
            .select('invite_code') \
            .eq('inviter_user_id', user_id) \
            .eq('status', 'pending') \
            .order('created_at', desc=True) \
            .limit(1) \
            .execute()
        if res.data:
            code = res.data[0]['invite_code']
            base = request.host_url.rstrip('/')
            return jsonify({'success': True, 'invite_link': f"{base}/?invite={code}"})
        return jsonify({'success': False})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/invites/create', methods=['POST'])
def create_friend_invite():
    """Create a new friend invitation with test results sharing"""
    try:
        invite_data = request.get_json()
        
        if invite_data.get('inviter_test_results') is None:
            return jsonify({'error': 'Test results are required to create invite'}), 400
        
        # Email is optional — validate format only if provided
        invited_email = invite_data.get('invited_email') or None
        if invited_email:
            email_format_pattern = r'^[^\s@]+@[^\s@]+\.[^\s@]+$'
            if not re.match(email_format_pattern, invited_email):
                return jsonify({'error': 'Invalid email format'}), 400
        
        # Create invite record in database
        invite_creation_result = user_db.create_invite(
            inviter_user_id=invite_data.get('inviter_user_id'),
            invited_email=invited_email,
            inviter_test_results=json.dumps(invite_data['inviter_test_results'])
        )
        
        if invite_creation_result['success']:
            # Generate shareable invitation link
            application_base_url = request.host_url.rstrip('/')
            shareable_invite_link = f"{application_base_url}/?invite={invite_creation_result['invite']['invite_code']}"
            
            return jsonify({
                'success': True,
                'invite': invite_creation_result['invite'],
                'invite_link': shareable_invite_link,
                'message': 'Invite created successfully'
            })
        else:
            return jsonify({'error': invite_creation_result['error']}), 400
            
    except Exception as error:
        return jsonify({'error': f'Failed to create invite: {str(error)}'}), 500

@app.route('/api/invites/validate/<invite_code>', methods=['GET'])
def validate_friend_invite(invite_code):
    """Validate friend invitation code and return invitation details"""
    try:
        validation_result = user_db.validate_invite_code(invite_code)
        
        if validation_result['success']:
            return jsonify({
                'success': True,
                'invite': validation_result['invite']
            })
        else:
            return jsonify({'error': validation_result['error']}), 404
            
    except Exception as error:
        return jsonify({'error': f'Failed to validate invite: {str(error)}'}), 500

@app.route('/api/invites/accept', methods=['POST'])
def accept_friend_invite():
    """Accept friend invitation and store invited user's test results"""
    try:
        acceptance_data = request.get_json()
        
        # Validate required acceptance fields
        if not acceptance_data.get('invite_code'):
            return jsonify({'error': 'Invite code is required'}), 400
        
        # Process invite acceptance in database
        # Note: test_results is now optional (database will fetch existing card if missing)
        acceptance_result = user_db.accept_invite(
            invite_code=acceptance_data['invite_code'],
            invited_user_id=acceptance_data.get('user_id'),  # Optional for anonymous users
            invited_test_results=json.dumps(acceptance_data.get('test_results'))
        )
        
        if acceptance_result['success']:
            return jsonify({
                'success': True,
                'message': acceptance_result['message'],
                'inviter_name': acceptance_result.get('inviter_name'),
                'connection_id': acceptance_result.get('connection_id')
            })
        else:
            return jsonify({'error': acceptance_result['error']}), 400
            
    except Exception as error:
        return jsonify({'error': f'Failed to accept invite: {str(error)}'}), 500

@app.route('/api/invites/link', methods=['POST'])
def link_anonymous_invite_endpoint():
    """Link an anonymous connection to a newly registered user"""
    try:
        data = request.get_json()
        if not data.get('connection_id') or not data.get('user_id'):
            return jsonify({'error': 'connection_id and user_id are required'}), 400
            
        result = user_db.link_anonymous_invite(data['connection_id'], data['user_id'])
        if result['success']:
            return jsonify({'success': True, 'message': result['message']})
        else:
            return jsonify({'error': result['error']}), 400
    except Exception as error:
        return jsonify({'error': f'Failed to link invite: {str(error)}'}), 500

@app.route('/api/invites/user/<user_id>', methods=['GET'])
def get_user_sent_invites(user_id):
    """Get all connections for a user (sent + received), supporting fallback Clerk IDs"""
    try:
        # clerk_id is passed when the user's backend id (UUID) may differ from the
        # Clerk ID stored in inviter_user_id (due to historical fallback-mode sessions)
        clerk_id = request.args.get('clerk_id')
        user_invites_result = user_db.get_user_invites(user_id, clerk_id=clerk_id)
        
        if user_invites_result['success']:
            return jsonify({
                'success': True,
                'invites': user_invites_result['invites']
            })
        else:
            return jsonify({'error': user_invites_result['error']}), 500
            
    except Exception as error:
        return jsonify({'error': f'Failed to get invites: {str(error)}'}), 500

@app.route('/api/invites/<invite_id>', methods=['DELETE'])
def delete_connection_endpoint(invite_id):
    """Sever a specific connection by deleting the invite from the database"""
    try:
        data = request.get_json() or {}
        user_id = data.get('user_id')
        clerk_id = data.get('clerk_id')
        
        if not user_id:
            return jsonify({'error': 'User ID is required'}), 400
            
        disconnect_result = user_db.delete_invite(invite_id, user_id, clerk_id)
        
        if disconnect_result['success']:
            return jsonify({
                'success': True,
                'message': disconnect_result['message']
            })
        else:
            return jsonify({'error': disconnect_result['error']}), 500
            
    except Exception as error:
        return jsonify({'error': f'Failed to disconnect friend: {str(error)}'}), 500


# ==== COMPATIBILITY ANALYSIS ENDPOINTS ====

@app.route('/api/compatibility/analyze', methods=['POST'])
def analyze_compatibility_endpoint():
    """Trigger LLM-based compatibility analysis between two connected users"""
    try:
        from llm_integration import CompatibilityAnalyzer
        data = request.get_json()
        connection_id = data.get('connection_id')
        user1_id = data.get('user1_id')
        user2_id = data.get('user2_id')
        theme = data.get('theme', 'dharmony')
        profile1 = data.get('profile1')
        profile2 = data.get('profile2')
        provider = data.get('provider')

        if not all([connection_id, user1_id, user2_id, profile1, profile2]):
            return jsonify({'success': False, 'error': 'Missing required analysis data'}), 400

        analyzer = CompatibilityAnalyzer(provider=provider)
        result = analyzer.analyze_compatibility(profile1, profile2, theme)

        if result['success']:
            # Save to database
            db_res = user_db.save_compatibility_report(
                connection_id=connection_id,
                user1_id=user1_id,
                user2_id=user2_id,
                theme=theme,
                score=result['report'].get('compatibility_score', 0),
                report_json=result['report']
            )
            result['saved'] = db_res['success']
            result['report_id'] = db_res.get('report_id')

        return jsonify(result)

    except Exception as e:
        logger.error(f"API compatibility analysis failed: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/compatibility/latest/<connection_id>', methods=['GET'])
def get_latest_compatibility(connection_id):
    """Retrieve the latest compatibility report for a given connection"""
    try:
        result = user_db.get_latest_compatibility_report(connection_id)
        return jsonify(result)
    except Exception as e:
        logger.error(f"Failed to fetch compatibility report: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/compatibility/user/<user_id>', methods=['GET'])
def get_user_compatibility_reports(user_id):
    """Retrieve all compatibility reports for a user across all connections"""
    try:
        result = user_db.get_all_user_compatibility_reports(user_id)
        return jsonify(result)
    except Exception as e:
        logger.error(f"Failed to fetch user compatibility reports: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500

# ==== LLM INTEGRATION ENDPOINTS ====

def allowed_file(filename):
    """Check if file extension is allowed"""
    return '.' in filename and \
           filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


@app.route('/api/llm/providers', methods=['GET'])
def get_llm_providers():
    """Get list of available LLM providers and their configuration status"""
    try:
        providers = get_available_providers()
        provider_info = {}
        
        for provider in ['openai', 'gemini']:
            config_info = validate_provider_config(provider)
            provider_info[provider] = {
                'available': provider in providers,
                'configured': config_info.get('configured', False),
                'model': config_info.get('model', ''),
                'missing_config': config_info.get('missing', [])
            }
        
        return jsonify({
            'success': True,
            'providers': provider_info,
            'default_provider': os.getenv('LLM_PROVIDER', 'openai')
        })
        
    except Exception as error:
        return jsonify({'error': f'Failed to get provider info: {str(error)}'}), 500


@app.route('/api/llm/analyze', methods=['POST'])
def analyze_with_llm():
    """
    Comprehensive handwriting analysis using LLM vision models
    
    Expected form data:
    - handwriting_image: Image file (PNG/JPG)
    - user_data: JSON string with user profile
    - analysis_result: JSON string with brain dominance results
    - provider: Optional LLM provider ('openai' or 'gemini')
    - custom_prompt: Optional custom system prompt
    """
    try:
        # Validate request
        print(f"DEBUG - Request files: {list(request.files.keys())}")
        print(f"DEBUG - Request form: {list(request.form.keys())}")
        
        if 'handwriting_image' not in request.files:
            print("DEBUG - ERROR: No handwriting_image in request.files")
            return jsonify({'error': 'No handwriting image provided'}), 400
            
        file = request.files['handwriting_image']
        print(f"DEBUG - File received: {file.filename}")
        
        if file.filename == '':
            print("DEBUG - ERROR: Empty filename")
            return jsonify({'error': 'No file selected'}), 400
            
        if not allowed_file(file.filename):
            print(f"DEBUG - ERROR: Invalid file type: {file.filename}")
            return jsonify({'error': 'Invalid file type. Only PNG/JPG allowed'}), 400
        
        # Get form data
        user_data_str = request.form.get('user_data', '{}')
        analysis_result_str = request.form.get('analysis_result', '{}')
        provider = request.form.get('provider', None)
        custom_prompt = request.form.get('custom_prompt', None)
        
        print(f"DEBUG - user_data length: {len(user_data_str)}")
        print(f"DEBUG - analysis_result length: {len(analysis_result_str)}")
        
        # Parse JSON data
        try:
            user_data = json.loads(user_data_str)
            analysis_result = json.loads(analysis_result_str)
            
            # Ensure they are dicts to prevent NoneType errors
            if not isinstance(user_data, dict):
                user_data = {}
            if not isinstance(analysis_result, dict):
                analysis_result = {}
                
            print(f"DEBUG - Parsed user_data keys: {user_data.keys()}")
            print(f"DEBUG - Parsed analysis_result keys: {analysis_result.keys()}")
        except json.JSONDecodeError as e:
            print(f"DEBUG - ERROR: JSON decode failed: {e}")
            return jsonify({'error': 'Invalid JSON data in user_data or analysis_result'}), 400
        
        # Note: analysis_result is kept for backward compatibility but is no longer 
        # required for the LLM analysis (handwriting image is the primary input)
        
        # Save uploaded file
        filename = secure_filename(f"{uuid.uuid4()}_{file.filename}")
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        file.save(filepath)
        
        # Try analysis with automatic retry on JSON failure
        max_retries = 2
        attempt = 0
        monolithic_data = {}
        result = {} # Initialize result outside the loop

        while attempt <= max_retries:
            try:
                # Initialize analyzer with specified or default provider
                analyzer = HandwritingAnalyzer(provider=provider)
                
                # Perform analysis
                result = analyzer.analyze_handwriting(
                    user_data=user_data,
                    analysis_result=analysis_result,
                    image_path=filepath,
                    custom_prompt=custom_prompt
                )
                
                # Immediately catch LLM provider errors (like 429)
                if not result.get('success', True):
                    error_msg = result.get('error', 'Unknown error')
                    print(f"DEBUG - ERROR from LLM provider: {error_msg}")
                    
                    # Specifically handle Rate Limits (429) - No retry for 429 to avoid spamming
                    if '429' in str(error_msg) or 'Too Many Requests' in str(error_msg):
                        return jsonify({
                            'success': False,
                            'error': "AI Servers are currently overloaded. Please wait a minute and try again."
                        }), 429
                        
                    # Map technical errors to friendly messages
                    if 'timed out' in str(error_msg).lower() or 'timeout' in str(error_msg).lower():
                        friendly_msg = "Analysis is taking longer than expected. Please try again."
                    elif 'connection' in str(error_msg).lower() or 'network' in str(error_msg).lower():
                        friendly_msg = "Couldn't reach the AI server. Check your connection and try again."
                    else:
                        friendly_msg = "Something went wrong with the analysis. Please try again."
                    return jsonify({
                        'success': False,
                        'error': friendly_msg
                    }), 500

                # 1. Parse Monolithic JSON Response
                raw_analysis_content = result.get('analysis', '{}')
                print(f"DEBUG - Attempt {attempt + 1}: Raw LLM response length: {len(raw_analysis_content)}")
                
                # Run robust extraction as a safety net against whitespace, markdown artifacts, 
                # or subtle parsing errors.
                clean_content = extract_json_string(raw_analysis_content)

                try:
                    monolithic_data = json.loads(clean_content)
                    print(f"DEBUG - Successfully parsed monolithic_data on attempt {attempt + 1}")
                    
                    # Validate that the image actually contains handwriting
                    if monolithic_data.get('is_handwriting') is False:
                        print("DEBUG - ERROR: Image rejected - No handwriting detected by AI.")
                        return jsonify({
                            'success': False,
                            'error': 'NOT_HANDWRITING',
                            'message': 'No handwriting detected in the image. Please upload a clear photo of handwritten text.'
                        }), 400

                    # Validate cards_data was generated — retry if LLM skipped it
                    if not monolithic_data.get('cards_data'):
                        print(f"DEBUG - WARNING: Attempt {attempt + 1} — LLM returned valid JSON but missing cards_data (prompt compliance failure)")
                        if attempt < max_retries:
                            print("DEBUG - Retrying to force cards_data generation...")
                            attempt += 1
                            continue
                        else:
                            print("DEBUG - Final attempt also missing cards_data — proceeding without cards")

                    break # Success! Exit retry loop
                except json.JSONDecodeError as e:
                    print(f"DEBUG - WARNING: Attempt {attempt + 1} failed JSON parse: {e}")
                    if attempt < max_retries:
                        print(f"DEBUG - Retrying analysis...")
                        attempt += 1
                        continue
                    else:
                        # Final failure
                        start_pos = max(0, e.pos - 100)
                        end_pos = min(len(clean_content), e.pos + 100)
                        print(f"DEBUG - Final failure context: ...{clean_content[start_pos:end_pos]}...")
                        monolithic_data = {'analysis': {'raw_analysis': raw_analysis_content}}
                        break
            except Exception as e:
                print(f"DEBUG - Error during analysis attempt {attempt + 1}: {e}")
                if attempt < max_retries:
                    attempt += 1
                    continue
                else:
                    return jsonify({'success': False, 'error': str(e)}), 500
        
        try:
            # Add analysis metadata
            result['request_id'] = str(uuid.uuid4())
            result['image_filename'] = filename
            result['analysis_timestamp'] = datetime.now().isoformat()
            
            # Save analysis to database if user_id is available
            print(f"DEBUG - User data keys: {user_data.keys()}")
            print(f"DEBUG - User ID present: {user_data.get('id')}")
            print(f"DEBUG - SAVING ANALYSIS FOR USER ID: {user_data.get('id')}")
            print(f"DEBUG - Analysis result keys: {result.keys()}")
            print(f"DEBUG - Analysis data length: {len(str(result.get('analysis', '')))}")
            
            if user_data.get('id'):
                try:
                    # 2. Extract Components from monolithic_data
                    analysis_data = monolithic_data.get('analysis', {})
                    cards_data = monolithic_data.get('cards_data', {})
                    comparison_notes = monolithic_data.get('comparison_notes', {})                       
                    
                    # Safety check: ensure they are dicts
                    if not isinstance(analysis_data, dict): analysis_data = {}
                    if not isinstance(cards_data, (dict, list)): cards_data = {}
                    if not isinstance(comparison_notes, dict): comparison_notes = {}
                    
                    print(f"DEBUG - Scheduled for DB: Analysis={bool(analysis_data)}, Cards={bool(cards_data)}")
                    
                    # VALIDATION STEP: Validate and fix themes before saving
                    if isinstance(cards_data, list):
                        for card in cards_data:
                            if isinstance(card, dict) and 'type' in card and 'content' in card:
                                card['content'], modified = validate_and_correct_card(card['type'], card['content'])
                                if modified:
                                    logger.info(f"Fixed invalid theme/data for card type: {card['type']}")

                    save_result = user_db.save_personality_analysis(
                        user_id=user_data.get('id'),
                        analysis_data=analysis_data,
                        handwriting_image_path=filepath,
                        brain_dominance_data=analysis_result
                    )
                    print(f"DEBUG - Database save result: {save_result}")
                    if save_result.get('success'):
                        result['saved_to_database'] = True
                        result['analysis_id'] = save_result.get('analysis_id')
                        result['analysis'] = analysis_data  # Return structured data
                        print(f"DEBUG - Successfully saved analysis with ID: {save_result.get('analysis_id')}")
                        
                        # Save Cards Data (IMMEDIATELY) if present
                        if cards_data and save_result.get('analysis_id'):
                            print(f"DEBUG - Saving generated cards for analysis {save_result.get('analysis_id')}")
                            card_save_result = user_db.save_character_cards_data(
                                analysis_id=save_result.get('analysis_id'),
                                user_id=user_data.get('id'),
                                cards_data=cards_data,
                                comparison_notes=comparison_notes,
                                generation_metadata={
                                    'provider': result.get('provider'),
                                    'timestamp': result.get('timestamp'),
                                    'source': 'single_shot_analysis'
                                }
                            )
                            # Attach to response so frontend can use immediately
                            result['cards_data'] = cards_data
                            result['comparison_notes'] = comparison_notes
                            result['cards_saved'] = card_save_result.get('success')
                            result['card_id'] = card_save_result.get('card_id')
                            print(f"DEBUG - Cards saved: {card_save_result.get('success')}, Card ID: {card_save_result.get('card_id')}")
                            
                            # Safer debug logging for cards
                            if isinstance(cards_data, dict):
                                print(f"DEBUG - Cards data keys: {list(cards_data.keys())}")
                                if 'personality_card' in cards_data:
                                    p_card = cards_data['personality_card']
                                    print(f"DEBUG - Personality card type: {type(p_card)}")
                                    if isinstance(p_card, dict):
                                        print(f"DEBUG - Personality card keys: {list(p_card.keys())}")
                    else:
                        print(f"DEBUG - Database save failed: {save_result}")
                except Exception as db_error:
                    print(f"Failed to save to database: {db_error}")
                    print(f"DEBUG - Database save exception: {db_error}")
                    result['database_save_error'] = str(db_error)
            else:
                print(f"DEBUG - No user ID found, not saving to database")
                # Still extract cards_data so frontend/tests can display results without auth
                guest_cards = monolithic_data.get('cards_data')
                if guest_cards:
                    result['cards_data'] = guest_cards
                    result['comparison_notes'] = monolithic_data.get('comparison_notes', {})
                    result['success'] = True

            return jsonify(result)
            
        finally:
            # Only clean up if we didn't save to database (temporary analysis)
            # If saved to database, keep file for character card generation
            if not user_data.get('id') or not result.get('saved_to_database'):
                try:
                    os.remove(filepath)
                except OSError:
                    pass  # File cleanup is best effort
                
    except Exception as error:
        import traceback
        traceback.print_exc()
        return jsonify({
            'success': False,
            'error': f'Analysis failed: {str(error)}',
            'timestamp': datetime.now().isoformat()
        }), 500


@app.route('/api/llm/test', methods=['POST'])
def test_llm_connection():
    """Test LLM provider connection and configuration"""
    try:
        provider = request.json.get('provider', 'openai')
        
        # Validate provider configuration
        config_info = validate_provider_config(provider)
        
        if not config_info.get('configured'):
            return jsonify({
                'success': False,
                'error': f'Provider {provider} not properly configured',
                'missing_config': config_info.get('missing', [])
            }), 400
        
        # Initialize analyzer
        analyzer = HandwritingAnalyzer(provider=provider)
        
        # Test with minimal data (no actual API call)
        return jsonify({
            'success': True,
            'provider': provider,
            'model': config_info.get('model', ''),
            'message': f'{provider.title()} provider is properly configured',
            'timestamp': datetime.now().isoformat()
        })
        
    except Exception as error:
        return jsonify({
            'success': False,
            'error': f'Connection test failed: {str(error)}',
            'timestamp': datetime.now().isoformat()
        }), 500


@app.route('/api/llm/prompt', methods=['GET', 'POST'])  
def manage_system_prompt():
    """Get or update the system prompt for LLM analysis"""
    
    if request.method == 'GET':
        # Return default system prompt
        analyzer = HandwritingAnalyzer()
        return jsonify({
            'success': True,
            'system_prompt': analyzer.get_system_prompt(),
            'timestamp': datetime.now().isoformat()
        })
    
    elif request.method == 'POST':
        # Update system prompt (for future: save to config/database)
        custom_prompt = request.json.get('system_prompt', '')
        
        if not custom_prompt.strip():
            return jsonify({'error': 'System prompt cannot be empty'}), 400
        
        # For now, just validate and return success
        # TODO: Implement prompt storage and management
        return jsonify({
            'success': True,
            'message': 'System prompt validated successfully',
            'prompt_length': len(custom_prompt),
            'timestamp': datetime.now().isoformat()
        })


# ==== PROMPT MANAGEMENT ENDPOINTS ====

@app.route('/api/prompts', methods=['GET'])
def get_all_prompts():
    """Get list of all available prompts with metadata"""
    try:
        prompts = prompt_manager.get_available_prompts()
        stats = prompt_manager.get_prompt_stats()
        
        return jsonify({
            'success': True,
            'prompts': prompts,
            'stats': stats,
            'timestamp': datetime.now().isoformat()
        })
        
    except Exception as error:
        return jsonify({'error': f'Failed to get prompts: {str(error)}'}), 500


@app.route('/api/prompts/<prompt_id>', methods=['GET'])
def get_prompt(prompt_id: str):
    """Get a specific prompt by ID"""
    try:
        prompt_content = prompt_manager.get_prompt(prompt_id)
        
        if prompt_content is None:
            return jsonify({'error': 'Prompt not found'}), 404
        
        return jsonify({
            'success': True,
            'prompt_id': prompt_id,
            'content': prompt_content,
            'character_count': len(prompt_content),
            'word_count': len(prompt_content.split()),
            'timestamp': datetime.now().isoformat()
        })
        
    except Exception as error:
        return jsonify({'error': f'Failed to get prompt: {str(error)}'}), 500


@app.route('/api/prompts/<prompt_id>', methods=['POST', 'PUT'])
def save_prompt(prompt_id: str):
    """Save or update a specific prompt"""
    try:
        content = request.json.get('content', '')
        
        if not content.strip():
            return jsonify({'error': 'Prompt content is required'}), 400
        
        result = prompt_manager.save_prompt(prompt_id, content)
        
        if result['success']:
            return jsonify(result)
        else:
            return jsonify(result), 400
            
    except Exception as error:
        return jsonify({'error': f'Failed to save prompt: {str(error)}'}), 500


@app.route('/api/prompts/<prompt_id>', methods=['DELETE'])
def delete_prompt(prompt_id: str):
    """Delete a specific prompt"""
    try:
        result = prompt_manager.delete_prompt(prompt_id)
        
        if result['success']:
            return jsonify(result)
        else:
            return jsonify(result), 404
            
    except Exception as error:
        return jsonify({'error': f'Failed to delete prompt: {str(error)}'}), 500


@app.route('/api/prompts/analyze/<analysis_type>', methods=['POST'])
def analyze_with_specific_prompt(analysis_type: str):
    """
    Run analysis with specific prompt type
    
    analysis_type: 'analysis' for personality analysis, 'card' for card generation
    """
    try:
        # Validate analysis type
        if analysis_type not in ['analysis', 'card']:
            return jsonify({'error': 'Invalid analysis type. Use "analysis" or "card"'}), 400
        
        # Get the appropriate prompt
        if analysis_type == 'analysis':
            prompt_content = prompt_manager.get_prompt('analysis_prompt')
            prompt_name = 'analysis_prompt'
        else:  # card generation
            prompt_content = prompt_manager.get_prompt('card_generation_prompt')
            prompt_name = 'card_generation_prompt'
        
        if not prompt_content:
            return jsonify({
                'error': f'Prompt "{prompt_name}" not found. Please ensure the prompt file exists.'
            }), 404
        
        # For analysis type, expect multipart form data (with image)
        if analysis_type == 'analysis':
            # Validate request (similar to /api/llm/analyze)
            if 'handwriting_image' not in request.files:
                return jsonify({'error': 'No handwriting image provided'}), 400
                
            file = request.files['handwriting_image']
            if file.filename == '' or not allowed_file(file.filename):
                return jsonify({'error': 'Invalid image file'}), 400
            
            # Get form data
            user_data_str = request.form.get('user_data', '{}')
            analysis_result_str = request.form.get('analysis_result', '{}')
            provider = request.form.get('provider', None)
            
            # Parse JSON data
            try:
                user_data = json.loads(user_data_str)
                analysis_result = json.loads(analysis_result_str)
            except json.JSONDecodeError:
                return jsonify({'error': 'Invalid JSON data'}), 400
            
            # Save and process image
            filename = secure_filename(f"{uuid.uuid4()}_{file.filename}")
            filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
            file.save(filepath)
            
            try:
                # Run analysis with specific prompt
                analyzer = HandwritingAnalyzer(provider=provider)
                result = analyzer.analyze_handwriting(
                    user_data=user_data,
                    analysis_result=analysis_result,
                    image_path=filepath,
                    custom_prompt=prompt_content
                )
                
                result['prompt_used'] = prompt_name
                result['analysis_type'] = 'personality_analysis'
                
                return jsonify(result)
                
            finally:
                # Clean up uploaded file
                try:
                    os.remove(filepath)
                except OSError:
                    pass
        
        else:  # card generation type
            # For strict JSON card generation
            analysis_data = request.json.get('analysis_results', '')
            provider = request.json.get('provider', None)
            
            if not analysis_data:
                return jsonify({'error': 'Analysis results are required for card generation'}), 400
            
            # Parse analysis data
            parsed_analysis = analysis_data
            if isinstance(analysis_data, str):
                try:
                    parsed_analysis = json.loads(analysis_data)
                except:
                    parsed_analysis = {'raw_analysis': analysis_data}

            # Check for existing cards in DB to ensure idempotency
            # Try to get user_id from multiple places
            user_id = request.json.get('user_id') or parsed_analysis.get('user_id') or parsed_analysis.get('user_profile', {}).get('id')
            # Try to get analysis_id from multiple places
            analysis_id = request.json.get('analysis_id') or parsed_analysis.get('analysis_id')

            if user_id:
                existing_card = user_db.get_character_card(user_id, analysis_id)
                if existing_card['success'] and existing_card.get('card', {}).get('card_metadata', {}).get('is_json_structure'):
                    # Found existing JSON-structure card
                    logger.info(f"Returning existing card data for user {user_id}")
                    stored_card = existing_card['card']
                    try:
                        # Parse the stored JSON string back to object
                        cards_data = json.loads(stored_card['card_html'])
                        return jsonify({
                            'success': True,
                            'from_cache': True,
                            'cards_data': cards_data,
                            'comparison_notes': stored_card.get('card_metadata', {}).get('comparison_notes'),
                            'card_id': stored_card.get('card_id')
                        })
                    except Exception as e:
                        logger.error(f"Failed to parse stored card JSON: {e}")
                        # Fall through to regenerate if parsing fails
            
            # Initialize generator
            card_generator = CharacterCardGenerator(provider=provider)
            
            try:
                # Generate strict JSON data
                result = card_generator.generate_card_data(
                    analysis_data=parsed_analysis
                )
                
                if not result.get('success'):
                    return jsonify(result), 500

                # Save to Database
                if user_id:
                    # Construct generation metadata
                    gen_metadata = {
                        'provider': result.get('provider'),
                        'timestamp': result.get('timestamp'),
                        'prompt_used': prompt_name
                    }
                    
                    save_result = user_db.save_character_cards_data(
                        analysis_id=analysis_id, # Can be None if not linked strictly
                        user_id=user_id,
                        cards_data=result.get('cards_data'),
                        comparison_notes=result.get('comparison_notes'),
                        generation_metadata=gen_metadata
                    )
                    
                    if save_result['success']:
                        result['card_id'] = save_result['card_id']
                        result['saved'] = True
                    else:
                        logger.warning(f"Failed to save generated cards: {save_result.get('error')}")

                return jsonify(result)
                
            except Exception as e:
                return jsonify({
                    'success': False,
                    'error': f'Card generation failed: {str(e)}',
                    'timestamp': datetime.now().isoformat()
                }), 500
        
    except Exception as error:
        return jsonify({'error': f'Analysis failed: {str(error)}'}), 500


# ==== DATABASE INTEGRATION ENDPOINTS ====

@app.route('/api/analysis/save', methods=['POST'])
def save_analysis_to_database():
    """Save personality analysis results to database"""
    try:
        data = request.json
        user_id = data.get('user_id')
        analysis_data = data.get('analysis_data')
        brain_dominance_data = data.get('brain_dominance_data')
        handwriting_image_path = data.get('handwriting_image_path')
        
        if not user_id or not analysis_data:
            return jsonify({'error': 'User ID and analysis data are required'}), 400
        
        result = user_db.save_personality_analysis(
            user_id=user_id,
            analysis_data=analysis_data,
            handwriting_image_path=handwriting_image_path,
            brain_dominance_data=brain_dominance_data
        )
        
        return jsonify(result)
        
    except Exception as error:
        return jsonify({'error': f'Failed to save analysis: {str(error)}'}), 500


@app.route('/api/analysis/<user_id>', methods=['GET'])
def get_user_analysis(user_id: str):
    """Get latest personality analysis for user"""
    try:
        analysis_id = request.args.get('analysis_id')
        
        result = user_db.get_personality_analysis(user_id, analysis_id)
        
        return jsonify(result)
        
    except Exception as error:
        return jsonify({'error': f'Failed to get analysis: {str(error)}'}), 500


@app.route('/api/cards/save', methods=['POST'])
def save_character_card():
    """Save generated character card to database"""
    try:
        data = request.json
        analysis_id = data.get('analysis_id')
        user_id = data.get('user_id')
        card_html = data.get('card_html')
        card_metadata = data.get('card_metadata')
        generation_provider = data.get('generation_provider', 'openai')
        
        if not analysis_id or not user_id or not card_html:
            return jsonify({'error': 'Analysis ID, user ID, and card HTML are required'}), 400
        
        # Save comprehensive card data
        # Save legacy card data
        result = user_db.save_character_cards_data(
            analysis_id=analysis_id,
            user_id=user_id,
            cards_data={'legacy_html': card_html},
            comparison_notes=None,
            generation_metadata=card_metadata
        )
        
        return jsonify(result)
        
    except Exception as error:
        return jsonify({'error': f'Failed to save card: {str(error)}'}), 500


@app.route('/api/cards/<user_id>', methods=['GET'])
def get_user_character_card(user_id: str):
    """Get latest character card for user"""
    try:
        analysis_id = request.args.get('analysis_id')
        
        result = user_db.get_character_card(user_id, analysis_id)
        
        return jsonify(result)
        
    except Exception as error:
        return jsonify({'error': f'Failed to get card: {str(error)}'}), 500


@app.route('/api/user/<user_id>/handwriting', methods=['GET'])
def get_user_handwriting(user_id: str):
    """Get user's handwriting image"""
    try:
        # Get user's latest analysis to find handwriting image path
        analysis = user_db.get_personality_analysis(user_id)
        
        if not analysis.get('success') or not analysis.get('data'):
            return jsonify({'error': 'No analysis found for user'}), 404
            
        handwriting_path = analysis['data'].get('handwriting_image_path')
        
        if not handwriting_path:
            return jsonify({'error': 'No handwriting image found for user'}), 404
            
        # Check if file exists
        if not os.path.exists(handwriting_path):
            return jsonify({'error': 'Handwriting image file not found'}), 404
            
        return send_from_directory(os.path.dirname(handwriting_path), os.path.basename(handwriting_path))
        
    except Exception as error:
        return jsonify({'error': f'Failed to get handwriting: {str(error)}'}), 500



# =============================================================================
# COACH ROUTES
# =============================================================================

@app.route('/api/coach/chat', methods=['POST'])
def coach_chat():
    """AI Coach chat endpoint — user sends a message, coach replies with mem0-backed context."""
    try:
        data = request.get_json()
        user_id = data.get('user_id')
        message = data.get('message', '').strip()
        history = data.get('history', [])   # [{role, content}, ...]
        profile = data.get('profile', {})   # analysisResult from frontend

        if not user_id:
            return jsonify({'success': False, 'error': 'user_id required'}), 400
        if not message:
            return jsonify({'success': False, 'error': 'message required'}), 400

        result = coach_service.coach_chat(user_id, message, history, profile)
        return jsonify(result)

    except Exception as e:
        logger.error(f"coach_chat route error: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/coach/suggestions', methods=['GET'])
def coach_suggestions():
    """Return 3 personalized suggested prompts for the coach tab."""
    try:
        user_id = request.args.get('user_id')
        if not user_id:
            return jsonify({'success': False, 'error': 'user_id required'}), 400

        # Try to load profile from DB
        profile = {}
        try:
            card_result = user_db.get_character_card(user_id)
            if card_result.get('success') and card_result.get('card'):
                card_html = card_result['card'].get('card_html', '{}')
                profile = json.loads(card_html) if isinstance(card_html, str) else card_html
        except Exception as pe:
            logger.warning(f"Could not load profile for suggestions: {pe}")

        result = coach_service.get_suggestions(user_id, profile)
        return jsonify(result)

    except Exception as e:
        logger.error(f"coach_suggestions route error: {e}")
        return jsonify({'success': False, 'error': str(e), 'suggestions': [
            "What's one habit that could change everything?",
            "How can I make better decisions under pressure?",
            "What does my personality say about how I handle stress?"
        ]}), 200  # Soft fail — return fallback suggestions


@app.route('/api/coach/memories', methods=['GET'])
def coach_memories():
    """Get all memories for a user."""
    try:
        user_id = request.args.get('user_id')
        if not user_id:
            return jsonify({'success': False, 'error': 'user_id required'}), 400

        result = coach_service.get_memories(user_id)
        return jsonify(result)

    except Exception as e:
        logger.error(f"coach_memories route error: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/coach/memories/<memory_id>', methods=['DELETE'])
def delete_coach_memory(memory_id):
    """Delete a specific memory."""
    try:
        result = coach_service.delete_memory(memory_id)
        return jsonify(result)
    except Exception as e:
        logger.error(f"delete_coach_memory route error: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/coach/seed', methods=['POST'])
def seed_coach_memory():
    """Seed mem0 with user's personality profile (call after card generation)."""
    try:
        data = request.get_json()
        user_id = data.get('user_id')
        profile = data.get('profile', {})

        if not user_id:
            return jsonify({'success': False, 'error': 'user_id required'}), 400

        success = coach_service.seed_user_personality(user_id, profile)
        return jsonify({'success': success})

    except Exception as e:
        logger.error(f"seed_coach_memory route error: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


# ==========================================
# ENTERPRISE ROUTES
# ==========================================

@app.route('/api/enterprise/admin/me', methods=['GET'])
def get_enterprise_admin_profile():
    clerk_id = request.args.get('clerk_id')
    organization_id = request.args.get('organization_id')
    if not clerk_id: return jsonify({'error': 'Unauthorized'}), 401
    result = user_db.get_enterprise_admin(clerk_id, organization_id)
    return jsonify(result), 200 if result['success'] else 403

@app.route('/api/enterprise/admin/organizations', methods=['GET'])
def get_enterprise_admin_organizations():
    clerk_id = request.args.get('clerk_id')
    if not clerk_id: return jsonify({'error': 'Unauthorized'}), 401
    result = user_db.get_enterprise_admins_for_clerk(clerk_id)
    return jsonify(result), 200 if result['success'] else 500

@app.route('/api/enterprise/admin/organizations', methods=['POST'])
def create_enterprise_admin_organization():
    data = request.json or {}
    clerk_id = data.get('clerk_id')
    org_name = data.get('name')
    admin_email = data.get('admin_email')
    admin_name = data.get('admin_name')
    
    if not clerk_id or not org_name:
        return jsonify({'success': False, 'error': 'clerk_id and organization name are required'}), 400
        
    result = user_db.create_enterprise_organization(clerk_id, org_name, admin_email, admin_name)
    return jsonify(result), 200 if result['success'] else 500

@app.route('/api/enterprise/invites', methods=['POST'])
def create_enterprise_invite():
    data = request.json
    result = user_db.create_enterprise_invite(
        data.get('organization_id'), data.get('admin_id'),
        data.get('email'), data.get('name'), data.get('participant_type'),
        data.get('department'), data.get('location'), data.get('role_title'),
        data.get('tags')
    )
    if result['success']:
        user_db.log_enterprise_activity(
            data.get('organization_id'), 'invite_created', f"Invite created for {data.get('email')}", 
            admin_id=data.get('admin_id'), invite_id=result['invite']['id']
        )
    return jsonify(result), 200 if result['success'] else 500

@app.route('/api/enterprise/invites', methods=['GET'])
def get_enterprise_invites():
    org_id = request.args.get('organization_id')
    if not org_id: return jsonify({'error': 'Organization ID required'}), 400
    
    status = request.args.get('status')
    participant_type = request.args.get('participant_type')
    department = request.args.get('department')
    location = request.args.get('location')
    role_title = request.args.get('role_title') or request.args.get('role')
    tag = request.args.get('tag') or request.args.get('tags')
    
    return jsonify(user_db.get_enterprise_invites(
        org_id, status=status, participant_type=participant_type,
        department=department, location=location, role_title=role_title, tag=tag
    ))

@app.route('/api/enterprise/invites/<invite_id>', methods=['GET'])
def get_enterprise_invite_detail(invite_id):
    org_id = request.args.get('organization_id')
    if not org_id: return jsonify({'error': 'Organization ID required'}), 400
    res = user_db.client.table('enterprise_invites').select('*').eq('id', invite_id).eq('organization_id', org_id).execute()
    if res.data:
        return jsonify({'success': True, 'invite': res.data[0]})
    return jsonify({'success': False, 'error': 'Invite not found'}), 404

@app.route('/api/enterprise/invites/<invite_id>/resend', methods=['POST'])
def resend_enterprise_invite(invite_id):
    data = request.json or {}
    org_id = data.get('organization_id')
    if not org_id: return jsonify({'error': 'Organization ID required'}), 400
    res = user_db.client.table('enterprise_invites').select('*').eq('id', invite_id).eq('organization_id', org_id).execute()
    if not res.data:
        return jsonify({'success': False, 'error': 'Invite not found'}), 404
    invite = res.data[0]
    user_db.log_enterprise_activity(org_id, 'invite_resent', f"Invite resent to {invite['email']}", invite_id=invite_id)
    return jsonify({'success': True, 'message': 'Invite resent successfully', 'invite': invite})

@app.route('/api/enterprise/invites/<invite_id>/cancel', methods=['POST'])
def cancel_enterprise_invite(invite_id):
    org_id = request.json.get('organization_id')
    result = user_db.update_invite_status(invite_id, 'cancelled')
    if result['success']:
        user_db.log_enterprise_activity(org_id, 'invite_cancelled', 'Invite cancelled', invite_id=invite_id)
    return jsonify(result), 200 if result['success'] else 500

@app.route('/api/enterprise/assessment/<token>', methods=['GET'])
def validate_enterprise_invite(token):
    result = user_db.get_invite_by_token(token)
    if not result['success']: return jsonify(result), 404
    invite = result['invite']
    safe_data = {
        'success': True,
        'organization_name': invite.get('organization_name'),
        'organization_id': invite.get('organization_id'),
        'participant_email': invite.get('email'),
        'participant_name': invite.get('name'),
        'participant_type': invite.get('participant_type'),
        'status': invite.get('status'),
        'is_valid': invite.get('status') in ['pending', 'opened'],
        'is_completed': invite.get('status') == 'completed',
        'is_expired': invite.get('status') in ['expired', 'cancelled']
    }
    return jsonify(safe_data)

@app.route('/api/enterprise/assessment/<token>/opened', methods=['POST'])
def mark_enterprise_invite_opened(token):
    invite = user_db.get_invite_by_token(token)
    if invite['success'] and invite['invite']['status'] == 'pending':
        user_db.update_invite_status(invite['invite']['id'], 'opened')
        user_db.log_enterprise_activity(
            invite['invite']['organization_id'], 
            'invite_opened', 
            f"Invite opened by {invite['invite']['email']}", 
            invite_id=invite['invite']['id']
        )
    return jsonify({'success': True})

@app.route('/api/enterprise/assessment/<token>/start', methods=['POST'])
def start_enterprise_assessment(token):
    invite_res = user_db.get_invite_by_token(token)
    if not invite_res['success']: return jsonify({'error': 'Invalid token'}), 404
    invite = invite_res['invite']
    
    if invite['status'] not in ['pending', 'opened', 'started']:
        return jsonify({'error': 'Invite no longer valid'}), 400

    data = request.json
    org_id = invite['organization_id']
    invite_id = invite['id']
    
    # Create or update participant
    p_res = user_db.create_assessment_participant(
        org_id, invite_id, data.get('email', invite['email']), 
        data.get('name', invite['name']), invite['participant_type'],
        invite['department'], invite['location'], invite['role_title'], invite['tags']
    )
    if not p_res['success']: return jsonify(p_res), 500
    p_id = p_res['participant']['id']
    
    user_db.update_invite_status(invite_id, 'started')
    
    # Create test session memory
    test_session = create_test_session()
    test_session_id = test_session['session_id']
    
    # Create session, passing the unified test_session_id
    s_res = user_db.create_enterprise_session(org_id, p_id, invite_id, session_id=test_session_id)
    if not s_res['success']: return jsonify(s_res), 500
    
    user_db.log_enterprise_activity(org_id, 'assessment_started', f"Assessment started by {invite['email']}", participant_id=p_id, invite_id=invite_id)
    
    return jsonify({
        'success': True,
        'participant_id': p_id,
        'session_uuid': s_res['session']['session_id'],
        'test_session_id': test_session_id,
        'question': test_session['questions'][0],
        'progress': {'current': 1, 'total': test_session['total_questions'], 'percentage': round((1 / test_session['total_questions']) * 100)}
    })

@app.route('/api/enterprise/assessment/<token>/question', methods=['GET'])
def get_enterprise_assessment_question(token):
    invite_res = user_db.get_invite_by_token(token)
    if not invite_res['success']: return jsonify({'error': 'Invalid token'}), 404
    invite = invite_res['invite']
    
    if invite['status'] not in ['pending', 'opened', 'started']:
        return jsonify({'error': 'Invite no longer valid'}), 400
        
    res = user_db.client.table('enterprise_assessment_sessions').select('session_id').eq('invite_id', invite['id']).execute()
    if not res.data:
        return jsonify({'error': 'Session not started'}), 400
        
    session_id = res.data[0]['session_id']
    test_session = get_test_session(session_id)
    if not test_session:
        return jsonify({'error': 'Test session not found'}), 404
        
    if test_session['is_completed']:
        return jsonify({'error': 'Session already completed', 'completed': True}), 200
        
    current_question = test_session['questions'][test_session['current_question_index']]
    return jsonify({
        'success': True,
        'question': current_question,
        'progress': {
            'current': test_session['current_question_index'] + 1,
            'total': test_session['total_questions'],
            'percentage': round(((test_session['current_question_index'] + 1) / test_session['total_questions']) * 100)
        }
    })

@app.route('/api/enterprise/assessment/<token>/status', methods=['GET'])
def get_enterprise_assessment_status(token):
    invite_res = user_db.get_invite_by_token(token)
    if not invite_res['success']: return jsonify({'error': 'Invalid token'}), 404
    invite = invite_res['invite']
    return jsonify({
        'success': True,
        'status': invite['status'],
        'completed': invite['status'] == 'completed',
        'started': invite['status'] == 'started',
        'opened': invite['status'] == 'opened'
    })


@app.route('/api/enterprise/assessment/<token>/answer', methods=['POST'])
def submit_enterprise_answer(token):
    data = request.json
    session_id = data.get('test_session_id')
    option_id = data.get('option_id')
    
    session = get_test_session(session_id)
    if not session: return jsonify({'error': 'Session not found'}), 404
    if session['is_completed']: return jsonify({'error': 'Session already completed'}), 400
    
    current_question = session['questions'][session['current_question_index']]
    selected_option = next((opt for opt in current_question['answer_options'] if opt['id'] == option_id), None)
    if not selected_option: return jsonify({'error': 'Invalid option'}), 400
    
    updated_session = record_test_response(
        session_id, current_question['id'], option_id,
        selected_option['brain_dominance_type'], selected_option['score_value'],
        selected_option['personality_traits'], current_question['scoring_weight'],
        question_details=current_question, selected_option_details=selected_option
    )
    
    resp = {'success': True, 'session_completed': updated_session['is_completed']}
    
    if updated_session['is_completed']:
        user_responses = [{
            'brain_dominance_type': r['brain_dominance_type'], 'score_value': r['score_value'],
            'scoring_weight': r['scoring_weight'], 'personality_traits': r['personality_traits']
        } for r in updated_session['user_responses']]
        
        analysis = calculate_brain_dominance_results(user_responses)
        resp['analysis'] = analysis
        
        # Save to enterprise session
        session_uuid = data.get('session_uuid')
        if session_uuid:
            user_db.update_enterprise_session_answers(
                session_uuid, updated_session['user_responses'], False, analysis
            )
    else:
        resp['question'] = updated_session['questions'][updated_session['current_question_index']]
        resp['progress'] = {
            'current': updated_session['current_question_index'] + 1,
            'total': updated_session['total_questions'],
            'percentage': round(((updated_session['current_question_index'] + 1) / updated_session['total_questions']) * 100)
        }
        
    return jsonify(resp)

def process_handwriting_background(filepath, participant_id, brain_analysis, org_id, session_uuid):
    """Background task to run the full LLM analysis to avoid blocking the frontend."""
    with app.app_context():
        try:
            analyzer = HandwritingAnalyzer()
            result = analyzer.analyze_handwriting(
                user_data={'name': participant_id}, 
                analysis_result=brain_analysis, 
                image_path=filepath
            )
            
            if not result.get('success', True):
                logger.error(f"Background analysis failed: {result.get('error')}")
                user_db.mark_analysis_failed(org_id, participant_id, session_uuid, result.get('error'))
                return
                
            try:
                clean_content = extract_json_string(result.get('analysis', '{}'))
                monolithic_data = json.loads(clean_content)
            except Exception:
                monolithic_data = {}
                
            analysis_text = monolithic_data.get('analysis', '')
            cards = monolithic_data.get('cards_data', {})
            
            provider = os.getenv('LLM_PROVIDER', 'gemini')
            model = analyzer.config.GEMINI_MODEL if provider == 'gemini' else analyzer.config.OPENAI_VISION_MODEL
            
            user_db.save_enterprise_analysis(
                org_id, participant_id, session_uuid, analysis_text, 
                result.get('analysis', ''), provider, model
            )
            
            user_db.save_enterprise_character_cards(
                org_id, participant_id, session_uuid,
                cards.get('personality_card'), cards.get('character_card'), cards.get('growth_card'), cards
            )
            
            # If successful, remove any previous failure flags (by removing error_message and analysis_failed)
            # Actually, save_enterprise_character_cards will overwrite raw_cards_json since it does upsert, so we are good!
                    
        except Exception as e:
            import traceback
            logger.error(f"Background handwriting task failed: {str(e)}")
            logger.error(traceback.format_exc())
            user_db.mark_analysis_failed(org_id, participant_id, session_uuid, str(e))
        finally:
            if os.path.exists(filepath): os.remove(filepath)


@app.route('/api/enterprise/assessment/<token>/handwriting', methods=['POST'])
def submit_enterprise_handwriting(token):
    try:
        if 'image' not in request.files: return jsonify({'error': 'No image uploaded'}), 400
        
        invite_res = user_db.get_invite_by_token(token)
        if not invite_res['success']: return jsonify({'error': 'Invalid token'}), 404
        
        org_id = invite_res['invite']['organization_id']
        participant_id = request.form.get('participant_id')
        session_uuid = request.form.get('session_uuid')
        brain_analysis = json.loads(request.form.get('brain_analysis', '{}'))
        
        image_file = request.files['image']
        filename = secure_filename(f"enterprise_{uuid.uuid4()}_{image_file.filename}")
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        image_file.save(filepath)
        
        # 1. Quick Validation
        analyzer = HandwritingAnalyzer()
        is_handwriting = analyzer.validate_is_handwriting(filepath)
        
        if not is_handwriting:
            if os.path.exists(filepath): os.remove(filepath)
            return jsonify({'error': 'No handwriting detected. Please upload a clear photo of handwritten text.'}), 400
            
        # 2. Start Background Task
        thread = threading.Thread(
            target=process_handwriting_background,
            args=(filepath, participant_id, brain_analysis, org_id, session_uuid)
        )
        thread.start()
        
        # 3. Update Status and Return Success
        user_db.update_enterprise_session_answers(session_uuid, [], True)
        user_db.update_invite_status(invite_res['invite']['id'], 'completed')
        user_db.update_participant_status(participant_id, 'completed')
        user_db.log_enterprise_activity(org_id, 'assessment_completed', 'Assessment completed', participant_id=participant_id, invite_id=invite_res['invite']['id'])
        
        return jsonify({'success': True, 'message': 'Handwriting validated. Full analysis running in background.'})
        
    except Exception as e:
        logger.error(f"Enterprise handwriting error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/enterprise/participants', methods=['GET'])
def get_enterprise_participants():
    org_id = request.args.get('organization_id')
    if not org_id: return jsonify({'error': 'Organization ID required'}), 400
    
    status = request.args.get('status')
    participant_type = request.args.get('participant_type')
    department = request.args.get('department')
    location = request.args.get('location')
    role_title = request.args.get('role_title') or request.args.get('role')
    tag = request.args.get('tag') or request.args.get('tags')
    
    return jsonify(user_db.get_enterprise_participants(
        org_id, status=status, participant_type=participant_type,
        department=department, location=location, role_title=role_title, tag=tag
    ))

@app.route('/api/enterprise/participants/<participant_id>', methods=['GET'])
def get_enterprise_participant_detail(participant_id):
    org_id = request.args.get('organization_id')
    if not org_id: return jsonify({'error': 'Organization ID required'}), 400
    return jsonify(user_db.get_enterprise_participant_details(org_id, participant_id))

@app.route('/api/enterprise/participants/<participant_id>', methods=['DELETE'])
def delete_enterprise_participant(participant_id):
    org_id = request.args.get('organization_id')
    if not org_id: return jsonify({'error': 'Organization ID required'}), 400
    return jsonify(user_db.delete_participant(org_id, participant_id))

@app.route('/api/enterprise/participants/<participant_id>', methods=['PATCH'])
def update_enterprise_participant(participant_id):
    org_id = request.args.get('organization_id')
    if not org_id: return jsonify({'error': 'Organization ID required'}), 400
    
    data = request.json or {}
    name = data.get('name')
    dept = data.get('department')
    role_title = data.get('role_title')
    participant_type = data.get('participant_type')
    
    res = user_db.update_participant_details(org_id, participant_id, name, dept, role_title, participant_type)
    return jsonify(res)

@app.route('/api/enterprise/overview', methods=['GET'])
def get_enterprise_overview():
    org_id = request.args.get('organization_id')
    if not org_id: return jsonify({'error': 'Organization ID required'}), 400
    return jsonify(user_db.get_enterprise_overview(org_id))

@app.route('/api/enterprise/activity', methods=['GET'])
def get_enterprise_activity_log():
    org_id = request.args.get('organization_id')
    if not org_id: return jsonify({'error': 'Organization ID required'}), 400
    
    limit = request.args.get('limit', default=50, type=int)
    offset = request.args.get('offset', default=0, type=int)
    
    try:
        res = user_db.client.table('enterprise_activity_log')\
            .select('*')\
            .eq('organization_id', org_id)\
            .order('created_at', desc=True)\
            .range(offset, offset + limit - 1)\
            .execute()
        return jsonify({'success': True, 'activities': res.data or []})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/enterprise/analytics', methods=['GET'])
def get_enterprise_analytics_endpoint():
    org_id = request.args.get('organization_id')
    if not org_id: return jsonify({'error': 'Organization ID required'}), 400
    res = user_db.get_enterprise_analytics(org_id)
    return jsonify(res)


@app.route('/api/enterprise/insights', methods=['GET'])
def get_enterprise_insights_endpoint():
    org_id = request.args.get('organization_id')
    if not org_id: return jsonify({'error': 'Organization ID required'}), 400
    res = user_db.get_enterprise_insights(org_id)
    return jsonify(res)


@app.route('/api/enterprise/insights/generate', methods=['POST'])
def generate_enterprise_insights_endpoint():
    data = request.json or {}
    org_id = data.get('organization_id')
    category = data.get('category', 'synergy')
    
    if not org_id: return jsonify({'success': False, 'error': 'Organization ID required'}), 400
    
    # 1. Fetch organization name
    try:
        org_res = user_db.client.table('organizations').select('name').eq('id', org_id).execute()
        org_name = org_res.data[0]['name'] if org_res.data else 'Enterprise'
    except Exception:
        org_name = 'Enterprise'
        
    # 2. Get analytics to feed the prompt
    analytics_res = user_db.get_enterprise_analytics(org_id)
    if not analytics_res.get('success'):
        return jsonify({'success': False, 'error': 'Failed to compile organization analytics'}), 500
        
    analytics = analytics_res.get('analytics', {})
    if analytics.get('completed_assessments', 0) == 0:
        return jsonify({'success': False, 'error': 'No completed assessments found. Invite employees and have them complete the assessment first!'}), 400

    # 3. Generate insights using LLM
    from llm_integration import EnterpriseInsightsGenerator
    provider = os.getenv('LLM_PROVIDER', 'gemini')
    generator = EnterpriseInsightsGenerator(provider=provider)
    result = generator.generate_insights(org_name, analytics, category)
    
    if result.get('success'):
        # Save to DB/cache
        save_res = user_db.save_enterprise_insight(
            org_id=org_id,
            category=category,
            insight_text=result['insight_text'],
            metadata={'provider': provider, 'generated_at': result['timestamp']}
        )
        result['saved'] = save_res.get('success', False)
        if save_res.get('fallback'):
            result['fallback'] = True
            
        # Log this admin action
        user_db.log_enterprise_activity(
            org_id=org_id,
            event_type='insights_generated',
            message=f"Generated executive AI insights for category: {category}"
        )
            
    return jsonify(result)


@app.route('/api/enterprise/compatibility/analyze', methods=['POST'])
def analyze_enterprise_compatibility_endpoint():
    data = request.json or {}
    org_id = data.get('organization_id')
    p1_id = data.get('participant1_id')
    p2_id = data.get('participant2_id')
    theme = data.get('theme', 'workplace')
    
    if not all([org_id, p1_id, p2_id]):
        return jsonify({'success': False, 'error': 'Missing required fields'}), 400
        
    # 1. Fetch details of both participants
    p1_details = user_db.get_enterprise_participant_details(org_id, p1_id)
    p2_details = user_db.get_enterprise_participant_details(org_id, p2_id)
    
    if not p1_details or not p2_details:
        return jsonify({'success': False, 'error': 'One or both participants not found'}), 404
        
    # 2. Extract profile components for CompatibilityAnalyzer
    def extract_profile(p_details):
        card_data = p_details.get('enterprise_character_cards')
        char_card = {}
        if card_data and len(card_data) > 0:
            char_card = card_data[0].get('character_card') or {}
            
        sessions = p_details.get('enterprise_assessment_sessions')
        session_info = {}
        if sessions and len(sessions) > 0:
            session_info = sessions[0]
            
        return {
            'name': p_details.get('name'),
            'department': p_details.get('department'),
            'role_title': p_details.get('role_title'),
            'archetype': session_info.get('archetype'),
            'left_brain_score': session_info.get('left_brain_score'),
            'right_brain_score': session_info.get('right_brain_score'),
            'character_card': char_card
        }
        
    profile1 = extract_profile(p1_details)
    profile2 = extract_profile(p2_details)
    
    if not profile1.get('archetype') or not profile2.get('archetype'):
        return jsonify({'success': False, 'error': 'Both participants must have completed their assessments'}), 400

    # 3. Call CompatibilityAnalyzer
    from llm_integration import CompatibilityAnalyzer
    provider = os.getenv('LLM_PROVIDER', 'gemini')
    analyzer = CompatibilityAnalyzer(provider=provider)
    result = analyzer.analyze_compatibility(profile1, profile2, theme)
    
    if result.get('success'):
        score = result['report'].get('compatibility_score', 0)
        save_res = user_db.save_enterprise_compatibility_report(
            org_id=org_id,
            p1_id=p1_id,
            p2_id=p2_id,
            theme=theme,
            score=score,
            report_json=result['report']
        )
        result['saved'] = save_res.get('success', False)
        if save_res.get('fallback'):
            result['fallback'] = True
            
        # Log this action
        user_db.log_enterprise_activity(
            org_id=org_id,
            event_type='compatibility_analyzed',
            message=f"Analyzed synergy compatibility between {profile1['name']} and {profile2['name']}"
        )
            
    return jsonify(result)


@app.route('/api/enterprise/compatibility/latest', methods=['GET'])
def get_enterprise_compatibility_latest_endpoint():
    org_id = request.args.get('organization_id')
    p1_id = request.args.get('participant1_id')
    p2_id = request.args.get('participant2_id')
    
    if not all([org_id, p1_id, p2_id]):
        return jsonify({'success': False, 'error': 'Missing required fields'}), 400
        
    res = user_db.get_latest_enterprise_compatibility_report(org_id, p1_id, p2_id)
    return jsonify(res)


@app.route('/api/enterprise/roles', methods=['GET', 'POST'])
def enterprise_roles_endpoint():
    if request.method == 'GET':
        org_id = request.args.get('organization_id')
        if not org_id:
            return jsonify({'success': False, 'error': 'Missing organization_id'}), 400
        res = user_db.get_enterprise_roles(org_id)
        return jsonify(res)
    else: # POST
        data = request.json or {}
        org_id = data.get('organization_id')
        title = data.get('title')
        description = data.get('description', '')
        requirements = data.get('requirements', '')
        ideal_profile = data.get('ideal_profile', {})
        
        if not all([org_id, title]):
            return jsonify({'success': False, 'error': 'Missing required fields: organization_id, title'}), 400
            
        res = user_db.save_enterprise_role(org_id, title, description, requirements, ideal_profile)
        if res.get('success'):
            user_db.log_enterprise_activity(
                org_id=org_id,
                user_id='admin',
                event_type='role_created',
                message=f"Created custom role: {title}"
            )
        return jsonify(res)


@app.route('/api/enterprise/roles/<role_id>', methods=['DELETE'])
def enterprise_delete_role_endpoint(role_id):
    org_id = request.args.get('organization_id')
    if not org_id:
        return jsonify({'success': False, 'error': 'Missing organization_id'}), 400
    res = user_db.delete_enterprise_role(org_id, role_id)
    if res.get('success'):
        user_db.log_enterprise_activity(
            org_id=org_id,
            user_id='admin',
            event_type='role_deleted',
            message=f"Deleted custom role ID: {role_id}"
        )
    return jsonify(res)


@app.route('/api/enterprise/roles/analyze-fit', methods=['POST'])
def enterprise_analyze_role_fit_endpoint():
    data = request.json or {}
    org_id = data.get('organization_id')
    role_id = data.get('role_id')
    participant_id = data.get('participant_id')
    provider = data.get('provider') or os.environ.get('LLM_PROVIDER', 'gemini')
    
    if not all([org_id, role_id, participant_id]):
        return jsonify({'success': False, 'error': 'Missing required fields'}), 400
        
    part_res = user_db.get_participant_detail(participant_id, org_id)
    if not part_res.get('success') or not part_res.get('participant'):
        return jsonify({'success': False, 'error': 'Participant not found'}), 404
        
    participant = part_res['participant']
    
    if participant.get('status') != 'completed':
        return jsonify({'success': False, 'error': 'Participant has not completed their assessment yet'}), 400
        
    session = participant.get('enterprise_assessment_sessions', [{}])[0] if participant.get('enterprise_assessment_sessions') else {}
    card = participant.get('enterprise_character_cards', [{}])[0] if participant.get('enterprise_character_cards') else {}
    
    profile = {
        'name': participant.get('name', 'Anonymous'),
        'role_title': participant.get('role_title', ''),
        'archetype': session.get('archetype', 'Unknown'),
        'left_percentage': session.get('left_percentage', 50),
        'right_percentage': session.get('right_percentage', 50),
        'dominance': session.get('dominance', 'Balanced'),
        'character_card': card.get('cards_data', {})
    }
    
    roles_res = user_db.get_enterprise_roles(org_id)
    roles = roles_res.get('roles', [])
    role = next((r for r in roles if str(r.get('id')) == str(role_id)), None)
    if not role:
        return jsonify({'success': False, 'error': 'Role not found'}), 404
        
    from llm_integration import RoleFitAnalyzer
    analyzer = RoleFitAnalyzer(provider=provider)
    analysis_res = analyzer.analyze_fit(profile, role)
    
    if not analysis_res.get('success'):
        return jsonify(analysis_res), 500
        
    fit_score = analysis_res.get('fit_score', 70)
    save_res = user_db.save_enterprise_role_fit(
        org_id=org_id,
        role_id=role_id,
        participant_id=participant_id,
        fit_score=fit_score,
        report_json=analysis_res
    )
    
    if save_res.get('success'):
        user_db.log_enterprise_activity(
            org_id=org_id,
            user_id='admin',
            event_type='role_fit_evaluated',
            message=f"Evaluated role fit for {profile['name']} as {role['title']} (Score: {fit_score}%)"
        )
        
    return jsonify({
        'success': True,
        'fit_score': fit_score,
        'report_json': analysis_res
    })


@app.route('/api/enterprise/roles/fits', methods=['GET'])
def enterprise_get_role_fits_endpoint():
    org_id = request.args.get('organization_id')
    role_id = request.args.get('role_id')
    participant_id = request.args.get('participant_id')
    
    if not org_id:
        return jsonify({'success': False, 'error': 'Missing organization_id'}), 400
        
    if role_id and participant_id:
        res = user_db.get_latest_enterprise_role_fit(org_id, role_id, participant_id)
        return jsonify(res)
    elif role_id:
        res = user_db.get_enterprise_role_fits(org_id, role_id)
        return jsonify(res)
    else:
        return jsonify({'success': False, 'error': 'Missing role_id'}), 400


@app.errorhandler(404)
def not_found(error):
    # For API routes, return JSON error
    if request.path.startswith('/api/'):
        return jsonify({'error': 'API endpoint not found'}), 404
    # For other routes, serve React app (only in non-Vercel environments)
    # In Vercel, the CDN serves static files and handles SPA routing
    if os.environ.get('VERCEL'):
        return jsonify({'error': 'Not found'}), 404
    return send_from_directory(app.static_folder, 'index.html')

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 8080))
    debug = os.environ.get('DEBUG', 'False').lower() == 'true'
    
    print(f"🚀 Starting Mind Quest - Brain Dominance Assessment Application")
    print(f"📍 Application URL: http://localhost:{port}")
    print(f"🎨 Frontend: Served from /")
    print(f"🔧 API: Available at /api/*")
    print(f"📊 {len(TEST_QUESTIONS)} test questions loaded")
    print(f"🎲 Session-based testing enabled")
    print(f"💾 Database: User management and invites active")
    app.run(host='0.0.0.0', port=port, debug=debug)