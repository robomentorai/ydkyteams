"""
Vercel Serverless Function Entry Point
This file serves as the entry point for Vercel's Python serverless functions
All API routes are handled through this file
"""

import sys
import os

# Ensure the root directory is in Python path for imports
root_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if root_dir not in sys.path:
    sys.path.insert(0, root_dir)

# Set up environment for serverless
os.environ.setdefault('FLASK_ENV', 'production')
os.environ.setdefault('VERCEL', '1')

# Import the Flask app from main.py
from main import app

# Vercel expects an 'app' variable which is the WSGI application
# The app variable from main.py is already a Flask WSGI app

# For Vercel Python Runtime, we need to expose the WSGI app
application = app
