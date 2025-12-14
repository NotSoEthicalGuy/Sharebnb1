# PowerShell script to download face-api.js models
# Run this script from the models directory

$baseUrl = "https://raw.githubusercontent.com/justadudewhohacks/face-api.js-models/master/weights/"

$files = @(
    "tiny_face_detector_model-weights_manifest.json",
    "tiny_face_detector_model-shard1",
    "face_landmark_68_model-weights_manifest.json",
    "face_landmark_68_model-shard1",
    "face_recognition_model-weights_manifest.json",
    "face_recognition_model-shard1"
)

Write-Host "Downloading face-api.js models..." -ForegroundColor Green
Write-Host ""

foreach ($file in $files) {
    Write-Host "Downloading $file..." -ForegroundColor Yellow
    try {
        Invoke-WebRequest -Uri "$baseUrl$file" -OutFile $file -UseBasicParsing
        Write-Host "✓ $file downloaded successfully" -ForegroundColor Green
    }
    catch {
        Write-Host "✗ Failed to download $file" -ForegroundColor Red
        Write-Host "Error: $_" -ForegroundColor Red
    }
}

Write-Host ""
Write-Host "Download complete! Verifying files..." -ForegroundColor Green

$allDownloaded = $true
foreach ($file in $files) {
    if (Test-Path $file) {
        $size = (Get-Item $file).Length
        Write-Host "✓ $file ($([math]::Round($size/1KB, 2)) KB)" -ForegroundColor Green
    }
    else {
        Write-Host "✗ $file - MISSING" -ForegroundColor Red
        $allDownloaded = $false
    }
}

if ($allDownloaded) {
    Write-Host ""
    Write-Host "All models downloaded successfully!" -ForegroundColor Green
}
else {
    Write-Host ""
    Write-Host "Some files failed to download. Please try again." -ForegroundColor Red
}
