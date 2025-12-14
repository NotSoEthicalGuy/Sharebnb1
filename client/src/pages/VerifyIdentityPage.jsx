import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import * as faceapi from 'face-api.js';
import axios from 'axios';
import { useAppSelector, useAppDispatch } from '../store/hooks';
import { setUser } from '../store/slices/authSlice';
import LoadingSpinner from '../components/LoadingSpinner';

/**
 * VerifyIdentityPage Component
 * 
 * This component implements face recognition identity verification using face-api.js.
 * It compares the user's live webcam feed with their stored profile picture.
 * 
 * Features:
 * - Webcam access via navigator.mediaDevices.getUserMedia
 * - Face detection and recognition using face-api.js
 * - Face embedding extraction and comparison using Euclidean distance
 * - Similarity threshold: ≥ 0.75 for successful verification
 */
export default function VerifyIdentityPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { user, isAuthenticated } = useAppSelector((state) => state.auth);
  
  // State management
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState(null);
  const [error, setError] = useState(null);
  const [profileImageUrl, setProfileImageUrl] = useState(null);
  const [webcamReady, setWebcamReady] = useState(false);
  
  // Refs for video and canvas elements
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  
  // Similarity threshold (0.75 = 75% similarity required)
  const SIMILARITY_THRESHOLD = 0.75;

  /**
   * Load face-api.js models
   * Required models:
   * - TinyFaceDetector: Fast face detection
   * - FaceLandmark68Net: Face landmark detection
   * - FaceRecognitionNet: Face recognition/embedding extraction
   */
  useEffect(() => {
    const loadModels = async () => {
      try {
        setLoading(true);
        setError(null);

        // Models are loaded from the public/models directory
        // These models need to be downloaded and placed in public/models/
        const MODEL_URL = '/models';

        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
          faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
          faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
        ]);

        setModelsLoaded(true);
        console.log('Face-api.js models loaded successfully');
      } catch (err) {
        console.error('Error loading face-api.js models:', err);
        setError('Failed to load face recognition models. Please ensure models are in /public/models/ directory.');
      } finally {
        setLoading(false);
      }
    };

    loadModels();
  }, []);

  /**
   * Fetch user's profile image from backend
   */
  useEffect(() => {
    const fetchProfileImage = async () => {
      if (!user || !user.id) {
        setError('User not found. Please log in.');
        return;
      }

      try {
        const response = await axios.get(`/api/users/${user.id}/profile-image`);
        
        if (response.data.success && response.data.data.avatarUrl) {
          setProfileImageUrl(response.data.data.avatarUrl);
        } else {
          setError('No profile picture found. Please upload a profile picture first.');
        }
      } catch (err) {
        console.error('Error fetching profile image:', err);
        setError('Failed to fetch profile image. Please ensure you have uploaded a profile picture.');
      }
    };

    if (user && modelsLoaded) {
      fetchProfileImage();
    }
  }, [user, modelsLoaded]);

  /**
   * Initialize webcam stream
   */
  const startWebcam = async () => {
    try {
      setError(null);
      
      // Request webcam access
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { 
          width: 640, 
          height: 480,
          facingMode: 'user' // Front-facing camera
        }
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
        setWebcamReady(true);
      }
    } catch (err) {
      console.error('Error accessing webcam:', err);
      setError('Failed to access webcam. Please ensure camera permissions are granted.');
    }
  };

  /**
   * Stop webcam stream
   */
  const stopWebcam = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setWebcamReady(false);
  };

  /**
   * Calculate Euclidean distance between two face embeddings
   * Lower distance = higher similarity
   * @param {Float32Array} embedding1 - First face embedding
   * @param {Float32Array} embedding2 - Second face embedding
   * @returns {number} - Euclidean distance
   */
  const euclideanDistance = (embedding1, embedding2) => {
    let sum = 0;
    for (let i = 0; i < embedding1.length; i++) {
      const diff = embedding1[i] - embedding2[i];
      sum += diff * diff;
    }
    return Math.sqrt(sum);
  };

  /**
   * Convert distance to similarity score (0-1)
   * Distance of 0 = similarity of 1.0 (100%)
   * Distance of 1.0 = similarity of ~0.37 (37%)
   * @param {number} distance - Euclidean distance
   * @returns {number} - Similarity score (0-1)
   */
  const distanceToSimilarity = (distance) => {
    // Using exponential decay: similarity = e^(-distance)
    // This maps distance 0 to similarity 1.0, and distance 1.0 to similarity ~0.37
    return Math.exp(-distance);
  };

  /**
   * Detect face and extract embedding from an image
   * @param {HTMLImageElement|HTMLVideoElement} image - Image element
   * @returns {Promise<Float32Array|null>} - Face embedding or null if no face detected
   */
  const detectFaceAndExtractEmbedding = async (image) => {
    try {
      // Detect face with landmarks
      const detection = await faceapi
        .detectSingleFace(image, new faceapi.TinyFaceDetectorOptions())
        .withFaceLandmarks()
        .withFaceDescriptor();

      if (!detection) {
        return null;
      }

      // Return the face descriptor (embedding)
      return detection.descriptor;
    } catch (err) {
      console.error('Error detecting face:', err);
      return null;
    }
  };

  /**
   * Main verification function
   * Compares live webcam face with stored profile picture
   */
  const startVerification = async () => {
    if (!videoRef.current || !profileImageUrl || !modelsLoaded) {
      setError('Webcam, profile image, or models not ready');
      return;
    }

    setVerifying(true);
    setError(null);
    setVerificationResult(null);

    try {
      // Step 1: Load and detect face in profile image
      const profileImg = new Image();
      profileImg.crossOrigin = 'anonymous';
      
      await new Promise((resolve, reject) => {
        profileImg.onload = resolve;
        profileImg.onerror = reject;
        profileImg.src = profileImageUrl;
      });

      const profileEmbedding = await detectFaceAndExtractEmbedding(profileImg);
      
      if (!profileEmbedding) {
        setError('No face detected in profile picture. Please upload a clear photo with your face visible.');
        setVerifying(false);
        return;
      }

      // Step 2: Detect face in live webcam feed
      const video = videoRef.current;
      const webcamEmbedding = await detectFaceAndExtractEmbedding(video);

      if (!webcamEmbedding) {
        setError('No face detected in webcam. Please ensure your face is clearly visible and well-lit.');
        setVerifying(false);
        return;
      }

      // Step 3: Calculate Euclidean distance between embeddings
      const distance = euclideanDistance(profileEmbedding, webcamEmbedding);
      
      // Step 4: Convert distance to similarity score
      const similarity = distanceToSimilarity(distance);
      
      // Step 5: Determine if verification is successful (similarity >= 0.75)
      const isVerified = similarity >= SIMILARITY_THRESHOLD;

      setVerificationResult({
        success: isVerified,
        similarity: similarity,
        distance: distance,
        message: isVerified
          ? `Identity verified! Similarity: ${(similarity * 100).toFixed(1)}%`
          : `Verification failed. Similarity: ${(similarity * 100).toFixed(1)}% (Required: ${(SIMILARITY_THRESHOLD * 100).toFixed(0)}%)`,
      });

      // If verified, update user's verification status in the database
      if (isVerified) {
        try {
          const response = await axios.put('/api/profile', { is_verified: true });
          if (response.data.success && response.data.data) {
            // Update Redux store with the updated user data
            dispatch(setUser(response.data.data));
            console.log('Verification status updated successfully');
          }
        } catch (updateError) {
          console.error('Error updating verification status:', updateError);
          // Don't show error to user as verification was successful
          // The status will be updated on next profile fetch
        }
      }
    } catch (err) {
      console.error('Verification error:', err);
      setError('An error occurred during verification. Please try again.');
    } finally {
      setVerifying(false);
    }
  };

  // Cleanup webcam on unmount
  useEffect(() => {
    return () => {
      stopWebcam();
    };
  }, []);

  // Redirect if not authenticated
  if (!isAuthenticated) {
    navigate('/login');
    return null;
  }

  // Show loading while models are loading
  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex flex-col items-center justify-center min-h-[400px]">
          <LoadingSpinner />
          <p className="mt-4 text-gray-600">Loading face recognition models...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="bg-white border border-gray-200 rounded-xl p-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Identity Verification</h1>
        <p className="text-gray-600 mb-6">
          Verify your identity by comparing your live face with your profile picture.
        </p>

        {/* Error Message */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-800">{error}</p>
          </div>
        )}

        {/* Verification Result */}
        {verificationResult && (
          <div
            className={`mb-6 border rounded-lg p-6 ${
              verificationResult.success
                ? 'bg-green-50 border-green-300'
                : 'bg-red-50 border-red-200'
            }`}
          >
            <div className="flex items-start gap-4">
              {verificationResult.success ? (
                <div className="flex-shrink-0">
                  <svg
                    className="w-8 h-8 text-green-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </div>
              ) : (
                <div className="flex-shrink-0">
                  <svg
                    className="w-8 h-8 text-red-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </div>
              )}
              <div className="flex-1">
                <h3
                  className={`text-xl font-bold mb-2 ${
                    verificationResult.success ? 'text-green-800' : 'text-red-800'
                  }`}
                >
                  {verificationResult.success ? 'Verification Successful!' : 'Verification Failed'}
                </h3>
                <p
                  className={`font-semibold mb-2 ${
                    verificationResult.success ? 'text-green-700' : 'text-red-700'
                  }`}
                >
                  {verificationResult.message}
                </p>
                <p className="text-sm text-gray-600 mb-4">
                  Distance: {verificationResult.distance.toFixed(4)} | Similarity:{' '}
                  {(verificationResult.similarity * 100).toFixed(2)}%
                </p>
                {verificationResult.success && (
                  <Link
                    to="/account"
                    className="inline-flex items-center gap-2 bg-green-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-green-700 transition-colors"
                  >
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M10 19l-7-7m0 0l7-7m-7 7h18"
                      />
                    </svg>
                    Return to Profile
                  </Link>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Webcam Section */}
        <div className="mb-6">
          <div className="relative bg-gray-900 rounded-lg overflow-hidden mb-4" style={{ aspectRatio: '4/3' }}>
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className="w-full h-full object-cover"
              style={{ display: webcamReady ? 'block' : 'none' }}
            />
            {!webcamReady && (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-800">
                <div className="text-center text-gray-400">
                  <svg
                    className="w-16 h-16 mx-auto mb-2"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                    />
                  </svg>
                  <p>Webcam not started</p>
                </div>
              </div>
            )}
            <canvas ref={canvasRef} className="hidden" />
          </div>

          {/* Webcam Controls */}
          <div className="flex gap-3">
            {!webcamReady ? (
              <button
                onClick={startWebcam}
                className="bg-teal-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-teal-700 transition-colors"
              >
                Start Webcam
              </button>
            ) : (
              <>
                <button
                  onClick={stopWebcam}
                  className="bg-gray-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-gray-700 transition-colors"
                >
                  Stop Webcam
                </button>
                <button
                  onClick={startVerification}
                  disabled={verifying || !profileImageUrl}
                  className="bg-primary text-white px-6 py-3 rounded-lg font-medium hover:bg-primary-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                >
                  {verifying && <LoadingSpinner size="small" className="mr-2" />}
                  {verifying ? 'Verifying...' : 'Start Verification'}
                </button>
              </>
            )}
          </div>
        </div>

        {/* Instructions */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h3 className="font-semibold text-blue-900 mb-2">Instructions:</h3>
          <ul className="list-disc list-inside text-sm text-blue-800 space-y-1">
            <li>Ensure you have uploaded a profile picture with your face clearly visible</li>
            <li>Click "Start Webcam" and allow camera permissions</li>
            <li>Position your face in the center of the camera view</li>
            <li>Ensure good lighting and a clear view of your face</li>
            <li>Click "Start Verification" to compare your face with your profile picture</li>
            <li>Verification requires at least {SIMILARITY_THRESHOLD * 100}% similarity</li>
          </ul>
        </div>

        {/* Profile Image Preview (for debugging) */}
        {profileImageUrl && (
          <div className="mt-6">
            <p className="text-sm text-gray-600 mb-2">Profile Picture:</p>
            <img
              src={profileImageUrl}
              alt="Profile"
              className="w-32 h-32 rounded-full object-cover border-2 border-gray-300"
            />
          </div>
        )}
      </div>
    </div>
  );
}

