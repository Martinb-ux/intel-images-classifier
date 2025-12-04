"""
Vercel Serverless Function for Image Classification
This loads the model on-demand and performs classification
"""

from tensorflow import keras
import numpy as np
from PIL import Image
import io
import base64
import json

# Model will be loaded once and cached
model = None

def load_model():
    """Load the model (cached after first load)"""
    global model
    if model is None:
        # Load from the models directory
        model = keras.models.load_model('models/best_model.h5')
    return model

def handler(request):
    """Vercel serverless function handler"""

    # Handle CORS
    if request.method == 'OPTIONS':
        return {
            'statusCode': 200,
            'headers': {
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Methods': 'POST, OPTIONS',
                'Access-Control-Allow-Headers': 'Content-Type',
            },
            'body': ''
        }

    try:
        # Parse request
        body = json.loads(request.body)
        image_data = body.get('image', '')

        # Decode base64 image
        if ',' in image_data:
            image_data = image_data.split(',')[1]

        img_bytes = base64.b64decode(image_data)
        img = Image.open(io.BytesIO(img_bytes)).convert('RGB')

        # Preprocess
        img = img.resize((150, 150))
        img_array = np.array(img) / 255.0
        img_array = np.expand_dims(img_array, axis=0)

        # Load model and predict
        model = load_model()
        predictions = model.predict(img_array, verbose=0)[0]

        # Format results
        categories = ['buildings', 'forest', 'glacier', 'mountain', 'sea', 'street']
        results = [
            {'category': cat, 'confidence': float(pred * 100)}
            for cat, pred in zip(categories, predictions)
        ]
        results.sort(key=lambda x: x['confidence'], reverse=True)

        return {
            'statusCode': 200,
            'headers': {
                'Access-Control-Allow-Origin': '*',
                'Content-Type': 'application/json',
            },
            'body': json.dumps({
                'success': True,
                'predictions': results
            })
        }

    except Exception as e:
        return {
            'statusCode': 500,
            'headers': {
                'Access-Control-Allow-Origin': '*',
                'Content-Type': 'application/json',
            },
            'body': json.dumps({
                'success': False,
                'error': str(e)
            })
        }
