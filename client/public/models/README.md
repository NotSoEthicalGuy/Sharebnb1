# Face-API.js Models

This directory should contain the face-api.js model files required for face recognition.

## Downloading Models

You need to download the following model files and place them in this directory:

1. **tiny_face_detector_model-weights_manifest.json** and **tiny_face_detector_model-shard1**
2. **face_landmark_68_model-weights_manifest.json** and **face_landmark_68_model-shard1**
3. **face_recognition_model-weights_manifest.json** and **face_recognition_model-shard1**

## Quick Setup (Using Git - PowerShell)

The easiest way to get the models is to clone them from the face-api.js repository:

```powershell
# Navigate to the client/public directory
cd client/public

# Clone the models directory from face-api.js repository
git clone https://github.com/justadudewhohacks/face-api.js-models.git temp_models

# Copy the required models to the models directory
Copy-Item -Path "temp_models\tiny_face_detector\*" -Destination "models\" -Force
Copy-Item -Path "temp_models\face_landmark_68\*" -Destination "models\" -Force
Copy-Item -Path "temp_models\face_recognition\*" -Destination "models\" -Force

# Clean up
Remove-Item -Recurse -Force temp_models
```

## Manual Download

Alternatively, you can download the models manually:

1. Visit: https://github.com/justadudewhohacks/face-api.js-models
2. Navigate to the `weights` directory
3. Download the following files:
   - `tiny_face_detector_model-weights_manifest.json`
   - `tiny_face_detector_model-shard1`
   - `face_landmark_68_model-weights_manifest.json`
   - `face_landmark_68_model-shard1`
   - `face_recognition_model-weights_manifest.json`
   - `face_recognition_model-shard1`
4. Place all files in this `models/` directory

## Model Files Structure

After setup, your `models/` directory should contain:

```
models/
├── tiny_face_detector_model-weights_manifest.json
├── tiny_face_detector_model-shard1
├── face_landmark_68_model-weights_manifest.json
├── face_landmark_68_model-shard1
├── face_recognition_model-weights_manifest.json
└── face_recognition_model-shard1
```

## Verification

Once the models are in place, the VerifyIdentity page will automatically load them when you navigate to `/verify-identity`.

If you see an error about models not loading, ensure:
1. All 6 files are present in this directory
2. File names match exactly (case-sensitive)
3. Files are not corrupted

