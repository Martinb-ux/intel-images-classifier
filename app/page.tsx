'use client'

import { useState, useEffect, useCallback } from 'react'
import * as tf from '@tensorflow/tfjs'
import { useDropzone } from 'react-dropzone'
import { FiUploadCloud, FiImage, FiCheck, FiAlertCircle } from 'react-icons/fi'
import { motion, AnimatePresence } from 'framer-motion'

const CATEGORIES = ['buildings', 'forest', 'glacier', 'mountain', 'sea', 'street']
const IMG_HEIGHT = 150
const IMG_WIDTH = 150

interface Prediction {
  category: string
  confidence: number
}

export default function Home() {
  const [model, setModel] = useState<tf.LayersModel | null>(null)
  const [loading, setLoading] = useState(true)
  const [predicting, setPredicting] = useState(false)
  const [selectedImage, setSelectedImage] = useState<string | null>(null)
  const [predictions, setPredictions] = useState<Prediction[]>([])
  const [error, setError] = useState<string | null>(null)

  // Load the model on component mount
  useEffect(() => {
    const loadModel = async () => {
      try {
        setLoading(true)
        setError(null)

        // Load the model from the public directory
        const loadedModel = await tf.loadLayersModel('/model/model.json')
        setModel(loadedModel)
        console.log('Model loaded successfully!')
      } catch (err) {
        console.error('Error loading model:', err)
        setError('Failed to load the AI model. Please refresh the page.')
      } finally {
        setLoading(false)
      }
    }

    loadModel()
  }, [])

  const preprocessImage = async (imageFile: File): Promise<tf.Tensor> => {
    return new Promise((resolve) => {
      const reader = new FileReader()
      reader.onload = (e) => {
        const img = new Image()
        img.onload = () => {
          // Create a canvas to resize the image
          const canvas = document.createElement('canvas')
          canvas.width = IMG_WIDTH
          canvas.height = IMG_HEIGHT
          const ctx = canvas.getContext('2d')!
          ctx.drawImage(img, 0, 0, IMG_WIDTH, IMG_HEIGHT)

          // Convert to tensor and normalize
          const tensor = tf.browser.fromPixels(canvas)
            .toFloat()
            .div(255.0)
            .expandDims(0)

          resolve(tensor)
        }
        img.src = e.target?.result as string
      }
      reader.readAsDataURL(imageFile)
    })
  }

  const classifyImage = async (imageFile: File) => {
    if (!model) {
      setError('Model not loaded yet. Please wait...')
      return
    }

    try {
      setPredicting(true)
      setError(null)

      // Preprocess the image
      const tensor = await preprocessImage(imageFile)

      // Make prediction
      const prediction = model.predict(tensor) as tf.Tensor
      const probabilities = await prediction.data()

      // Create predictions array
      const preds: Prediction[] = CATEGORIES.map((category, index) => ({
        category,
        confidence: probabilities[index] * 100
      }))

      // Sort by confidence
      preds.sort((a, b) => b.confidence - a.confidence)
      setPredictions(preds)

      // Clean up tensors
      tensor.dispose()
      prediction.dispose()
    } catch (err) {
      console.error('Error classifying image:', err)
      setError('Failed to classify image. Please try another image.')
    } finally {
      setPredicting(false)
    }
  }

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      const file = acceptedFiles[0]
      const reader = new FileReader()

      reader.onload = () => {
        setSelectedImage(reader.result as string)
        classifyImage(file)
      }

      reader.readAsDataURL(file)
    }
  }, [model, classifyImage])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg', '.webp']
    },
    maxFiles: 1,
    disabled: !model || predicting
  })

  const getCategoryEmoji = (category: string) => {
    const emojis: { [key: string]: string } = {
      buildings: '🏢',
      forest: '🌲',
      glacier: '🏔️',
      mountain: '⛰️',
      sea: '🌊',
      street: '🛣️'
    }
    return emojis[category] || '📷'
  }

  const getCategoryColor = (category: string) => {
    const colors: { [key: string]: string } = {
      buildings: 'from-gray-500 to-gray-700',
      forest: 'from-green-500 to-green-700',
      glacier: 'from-cyan-400 to-blue-600',
      mountain: 'from-amber-600 to-orange-700',
      sea: 'from-blue-500 to-indigo-700',
      street: 'from-slate-600 to-slate-800'
    }
    return colors[category] || 'from-purple-500 to-purple-700'
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-100 via-purple-50 to-pink-100">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md shadow-lg sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center">
                <FiImage className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                  Intel Images Classifier
                </h1>
                <p className="text-sm text-gray-600">AI-Powered Scene Recognition</p>
              </div>
            </div>
            <div className="hidden md:flex items-center space-x-2">
              <div className={`w-3 h-3 rounded-full ${loading ? 'bg-yellow-400 pulse-animation' : 'bg-green-400'}`}></div>
              <span className="text-sm font-medium text-gray-700">
                {loading ? 'Loading Model...' : 'Model Ready'}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Hero Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-12"
        >
          <h2 className="text-5xl font-extrabold text-gray-900 mb-4">
            Discover What&apos;s in Your Image
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Upload an image and let our advanced CNN neural network classify it into one of six natural scene categories
          </p>
        </motion.div>

        {/* Categories Preview */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-12"
        >
          {CATEGORIES.map((category, index) => (
            <motion.div
              key={category}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3, delay: 0.1 * index }}
              className="category-card bg-white rounded-xl p-4 text-center shadow-md"
            >
              <div className="text-4xl mb-2">{getCategoryEmoji(category)}</div>
              <p className="text-sm font-semibold text-gray-700 capitalize">{category}</p>
            </motion.div>
          ))}
        </motion.div>

        {/* Upload Section */}
        <div className="grid lg:grid-cols-2 gap-8">
          {/* Upload Area */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
          >
            <div className="bg-white rounded-2xl shadow-xl p-8">
              <h3 className="text-2xl font-bold text-gray-800 mb-6 flex items-center">
                <FiUploadCloud className="mr-3 text-indigo-600" />
                Upload Image
              </h3>

              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start"
                >
                  <FiAlertCircle className="text-red-600 mt-0.5 mr-3 flex-shrink-0" />
                  <p className="text-sm text-red-800">{error}</p>
                </motion.div>
              )}

              <div
                {...getRootProps()}
                className={`upload-zone border-3 border-dashed rounded-xl p-12 text-center cursor-pointer transition-all
                  ${isDragActive ? 'border-indigo-600 bg-indigo-50' : 'border-gray-300 bg-gray-50'}
                  ${!model || predicting ? 'opacity-50 cursor-not-allowed' : 'hover:border-indigo-400'}`}
              >
                <input {...getInputProps()} />
                <FiUploadCloud className="mx-auto text-6xl text-indigo-600 mb-4" />
                <p className="text-lg font-semibold text-gray-700 mb-2">
                  {isDragActive ? 'Drop the image here' : 'Drag & drop an image here'}
                </p>
                <p className="text-sm text-gray-500">
                  or click to select from your device
                </p>
                <p className="text-xs text-gray-400 mt-3">
                  Supports: JPG, PNG, WEBP
                </p>
              </div>

              {selectedImage && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="mt-6"
                >
                  <img
                    src={selectedImage}
                    alt="Selected"
                    className="w-full h-64 object-cover rounded-xl shadow-lg"
                  />
                </motion.div>
              )}
            </div>
          </motion.div>

          {/* Results Area */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
          >
            <div className="bg-white rounded-2xl shadow-xl p-8 h-full">
              <h3 className="text-2xl font-bold text-gray-800 mb-6">
                Classification Results
              </h3>

              {predicting && (
                <div className="flex flex-col items-center justify-center h-64">
                  <div className="w-16 h-16 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-4"></div>
                  <p className="text-gray-600 font-medium">Analyzing image...</p>
                </div>
              )}

              {!predicting && predictions.length === 0 && (
                <div className="flex flex-col items-center justify-center h-64 text-gray-400">
                  <FiImage className="text-6xl mb-4" />
                  <p className="text-center">Upload an image to see classification results</p>
                </div>
              )}

              <AnimatePresence>
                {!predicting && predictions.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="space-y-4"
                  >
                    {predictions.map((pred, index) => (
                      <motion.div
                        key={pred.category}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className={`relative overflow-hidden rounded-xl p-4 ${
                          index === 0 ? 'ring-2 ring-indigo-600' : ''
                        }`}
                      >
                        <div className={`absolute inset-0 bg-gradient-to-r ${getCategoryColor(pred.category)} opacity-10`}></div>
                        <div className="relative flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <span className="text-3xl">{getCategoryEmoji(pred.category)}</span>
                            <div>
                              <p className="font-bold text-gray-800 capitalize flex items-center">
                                {pred.category}
                                {index === 0 && (
                                  <FiCheck className="ml-2 text-green-600" />
                                )}
                              </p>
                              <p className="text-sm text-gray-600">
                                Confidence: {pred.confidence.toFixed(2)}%
                              </p>
                            </div>
                          </div>
                          <div className="text-2xl font-bold text-gray-700">
                            {pred.confidence.toFixed(1)}%
                          </div>
                        </div>
                        <div className="mt-3 bg-gray-200 rounded-full h-2 overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${pred.confidence}%` }}
                            transition={{ duration: 0.8, delay: index * 0.1 }}
                            className={`h-full bg-gradient-to-r ${getCategoryColor(pred.category)}`}
                          />
                        </div>
                      </motion.div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </div>

        {/* Info Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.6 }}
          className="mt-12 bg-white rounded-2xl shadow-xl p-8"
        >
          <h3 className="text-2xl font-bold text-gray-800 mb-4">About This Classifier</h3>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="text-center p-4">
              <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-700 rounded-full flex items-center justify-center mx-auto mb-3">
                <span className="text-3xl text-white font-bold">6</span>
              </div>
              <h4 className="font-bold text-gray-800 mb-2">Categories</h4>
              <p className="text-sm text-gray-600">
                Classifies images into 6 natural scene categories
              </p>
            </div>
            <div className="text-center p-4">
              <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-purple-700 rounded-full flex items-center justify-center mx-auto mb-3">
                <span className="text-2xl text-white font-bold">CNN</span>
              </div>
              <h4 className="font-bold text-gray-800 mb-2">Deep Learning</h4>
              <p className="text-sm text-gray-600">
                Powered by Convolutional Neural Network architecture
              </p>
            </div>
            <div className="text-center p-4">
              <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-green-700 rounded-full flex items-center justify-center mx-auto mb-3">
                <span className="text-3xl text-white">⚡</span>
              </div>
              <h4 className="font-bold text-gray-800 mb-2">Real-time</h4>
              <p className="text-sm text-gray-600">
                Instant classification using TensorFlow.js in your browser
              </p>
            </div>
          </div>
        </motion.div>
      </main>

      {/* Footer */}
      <footer className="bg-white/80 backdrop-blur-md mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <p className="text-center text-gray-600">
            Built with TensorFlow, React, and Next.js | Intel Images Classification Project
          </p>
        </div>
      </footer>
    </div>
  )
}
