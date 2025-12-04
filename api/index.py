"""
Flask API for Intel Images Classification
Serverless function compatible with Vercel
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import numpy as np
from PIL import Image
import io
import base64
import os

app = Flask(__name__)
CORS(app)

# Categories for Intel Images Classification
CATEGORIES = ['buildings', 'forest', 'glacier', 'mountain', 'sea', 'street']

# Since we can't load the full TensorFlow model on Vercel (serverless limitations),
# we'll use TensorFlow.js on the client side instead
# This API serves as a template and health check

@app.route('/')
def home():
    """Health check endpoint"""
    return jsonify({
        'status': 'ok',
        'message': 'Intel Images Classification API',
        'version': '1.0.0',
        'categories': CATEGORIES
    })

@app.route('/api/health', methods=['GET'])
def health():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'service': 'Intel Images Classifier',
        'categories': CATEGORIES
    })

@app.route('/api/categories', methods=['GET'])
def get_categories():
    """Get all available categories"""
    return jsonify({
        'categories': CATEGORIES,
        'count': len(CATEGORIES)
    })

# Note: For Vercel deployment, we'll use TensorFlow.js on the client side
# because serverless functions have size and memory limitations
# The actual model inference will happen in the browser

if __name__ == '__main__':
    app.run(debug=True)
