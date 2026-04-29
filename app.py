"""
Azure Translator Dashboard - Python Flask Backend
Handles API endpoints for configuration management and translation
"""

import os
import json
import requests
from flask import Flask, render_template, jsonify, request, send_from_directory
from flask_cors import CORS
from dotenv import load_dotenv
from pathlib import Path

# Load environment variables
load_dotenv()

# Initialize Flask app
app = Flask(__name__, 
    static_folder='translator',
    static_url_path='/static',
    template_folder='translator'
)

# Enable CORS for all routes
CORS(app)

# ============================================
# CONFIGURATION
# ============================================

# Azure Translator Configuration
TRANSLATOR_API_KEY = os.getenv('TRANSLATOR_API_KEY', '')
TRANSLATOR_LOCATION = os.getenv('TRANSLATOR_LOCATION', '')
TRANSLATOR_ENDPOINT = os.getenv('TRANSLATOR_ENDPOINT', 'https://api.cognitive.microsofttranslator.com')

# File-based storage for configuration
CONFIG_FILE = Path(__file__).parent / 'config.json'

# ============================================
# UTILITY FUNCTIONS
# ============================================

def load_config():
    """Load configuration from file or environment"""
    if CONFIG_FILE.exists():
        try:
            with open(CONFIG_FILE, 'r') as f:
                return json.load(f)
        except Exception as e:
            print(f"Error loading config file: {e}")
    
    return {
        'apiKey': TRANSLATOR_API_KEY,
        'location': TRANSLATOR_LOCATION,
        'endpoint': TRANSLATOR_ENDPOINT
    }


def save_config(config):
    """Save configuration to file"""
    try:
        with open(CONFIG_FILE, 'w') as f:
            json.dump(config, f, indent=2)
        return True
    except Exception as e:
        print(f"Error saving config: {e}")
        return False


def is_config_valid():
    """Check if configuration is valid"""
    config = load_config()
    return bool(config.get('apiKey') and config.get('location'))


def translate_text(text, source_lang, target_lang):
    """
    Call Azure Translator Text API
    
    Args:
        text: Text to translate
        source_lang: Source language code (e.g., 'en')
        target_lang: Target language code (e.g., 'fr')
    
    Returns:
        dict: Translation result or error
    """
    config = load_config()
    api_key = config.get('apiKey')
    location = config.get('location')
    endpoint = config.get('endpoint', TRANSLATOR_ENDPOINT)
    
    if not api_key or not location:
        return {
            'error': 'Configuration incomplete. Please set API key and location.',
            'translation': None
        }
    
    try:
        # Prepare request
        headers = {
            'Ocp-Apim-Subscription-Key': api_key,
            'Ocp-Apim-Subscription-Region': location,
            'Content-Type': 'application/json'
        }
        
        params = {
            'api-version': '3.0',
            'from': source_lang,
            'to': target_lang
        }
        
        body = [{'text': text}]
        
        # Make API call
        response = requests.post(
            f'{endpoint}/translate',
            headers=headers,
            params=params,
            json=body,
            timeout=10
        )
        
        if response.status_code == 200:
            result = response.json()
            if result and len(result) > 0:
                translation = result[0].get('translations', [{}])[0].get('text', '')
                return {
                    'translation': translation,
                    'error': None
                }
        else:
            return {
                'error': f"Azure API error: {response.status_code}",
                'translation': None
            }
    
    except requests.exceptions.Timeout:
        return {
            'error': 'Request timeout. Please try again.',
            'translation': None
        }
    except requests.exceptions.RequestException as e:
        return {
            'error': f'Request error: {str(e)}',
            'translation': None
        }
    except Exception as e:
        return {
            'error': f'Unexpected error: {str(e)}',
            'translation': None
        }


# ============================================
# ROUTES
# ============================================

@app.route('/')
def index():
    """Serve the main dashboard page"""
    return send_from_directory(app.static_folder, 'index.html')


@app.route('/api/status', methods=['GET'])
def get_status():
    """Get current API status"""
    try:
        is_valid = is_config_valid()
        return jsonify({
            'status': 'ready' if is_valid else 'incomplete',
            'configured': is_valid,
            'message': 'Configuration complete and ready to translate' if is_valid else 'Please configure API key and location'
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/config', methods=['GET'])
def get_config():
    """Get current configuration (without exposing full API key)"""
    try:
        config = load_config()
        return jsonify({
            'apiKey': config.get('apiKey', ''),
            'location': config.get('location', ''),
            'endpoint': config.get('endpoint', TRANSLATOR_ENDPOINT)
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/config', methods=['POST'])
def save_config_endpoint():
    """Save configuration"""
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({'error': 'No data provided'}), 400
        
        api_key = data.get('apiKey', '').strip()
        location = data.get('location', '').strip()
        endpoint = data.get('endpoint', TRANSLATOR_ENDPOINT).strip()
        
        if not api_key or not location:
            return jsonify({'error': 'API key and location are required'}), 400
        
        config = {
            'apiKey': api_key,
            'location': location,
            'endpoint': endpoint or TRANSLATOR_ENDPOINT
        }
        
        if save_config(config):
            return jsonify(config), 200
        else:
            return jsonify({'error': 'Failed to save configuration'}), 500
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/config', methods=['DELETE'])
def delete_config():
    """Clear configuration"""
    try:
        empty_config = {
            'apiKey': '',
            'location': '',
            'endpoint': TRANSLATOR_ENDPOINT
        }
        
        if save_config(empty_config):
            return jsonify({'message': 'Configuration cleared', 'config': empty_config}), 200
        else:
            return jsonify({'error': 'Failed to clear configuration'}), 500
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/translate', methods=['POST'])
def translate():
    """Translate text using Azure Translator"""
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({'error': 'No data provided'}), 400
        
        text = data.get('text', '').strip()
        source_lang = data.get('from', 'en').strip()
        target_lang = data.get('to', 'es').strip()
        
        if not text:
            return jsonify({'error': 'Text to translate is required'}), 400
        
        if len(text) > 5000:
            return jsonify({'error': 'Text exceeds maximum length of 5000 characters'}), 400
        
        # Perform translation
        result = translate_text(text, source_lang, target_lang)
        
        if result.get('error'):
            return jsonify(result), 400
        
        return jsonify(result), 200
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500


# ============================================
# ERROR HANDLERS
# ============================================

@app.errorhandler(404)
def not_found(error):
    """Handle 404 errors"""
    return jsonify({'error': 'Not found'}), 404


@app.errorhandler(500)
def internal_error(error):
    """Handle 500 errors"""
    return jsonify({'error': 'Internal server error'}), 500


# ============================================
# MAIN
# ============================================

if __name__ == '__main__':
    # Development mode
    debug = os.getenv('FLASK_DEBUG', 'False').lower() == 'true'
    app.run(
        host='0.0.0.0',
        port=int(os.getenv('PORT', 5000)),
        debug=debug
    )
