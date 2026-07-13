// ===== AT Success - App Logic =====
let uploadedImage = null;
let uploadedFilename = '';
let currentStep = 1;

// ===== INIT =====
document.addEventListener('DOMContentLoaded', () => {
  checkAIStatus();
  setupDropZone();
  updateUI();
});

// ===== CHECK AI STATUS =====
async function checkAIStatus() {
  const badge = document.getElementById('aiBadge');
  const statusText = document.getElementById('aiStatusText');
  const dot = badge.querySelector('.pulse-dot');
  try {
    const r = await fetch('/api/status');
    const data = await r.json();
    if (data.openai) {
      badge.classList.add('active');
      dot.classList.remove('inactive');
      statusText.textContent = `OpenAI ${data.model}`;
    } else if (data.gemini) {
      badge.classList.add('active');
      dot.classList.remove('inactive');
      statusText.textContent = `Gemini ${data.model}`;
    } else {
      dot.classList.add('inactive');
      statusText.textContent = 'Demo Mode';
    }
  } catch {
    dot.classList.add('inactive');
    statusText.textContent = 'Demo Mode';
  }
}

// ===== DROP ZONE =====
function setupDropZone() {
  const zone = document.getElementById('dropZone');
  const input = document.getElementById('fileInput');

  zone.addEventListener('click', () => input.click());

  zone.addEventListener('dragover', (e) => {
    e.preventDefault();
    zone.classList.add('dragover');
  });

  zone.addEventListener('dragleave', () => {
    zone.classList.remove('dragover');
  });

  zone.addEventListener('drop', (e) => {
    e.preventDefault();
    zone.classList.remove('dragover');
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  });

  input.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) handleFile(file);
  });
}

function handleFile(file) {
  if (!file.type.match('image/')) {
    showError('Invalid file', 'Please upload a PNG, JPG, or WEBP image.');
    return;
  }
  if (file.size > 10 * 1024 * 1024) {
    showError('File too large', 'Maximum file size is 10 MB.');
    return;
  }

  const reader = new FileReader();
  reader.onload = (e) => {
    uploadedImage = e.target.result;
    uploadedFilename = file.name;
    showPreview();
    goToStep(2);
    autoDetectTimeframe();
  };
  reader.readAsDataURL(file);
}

// ===== CHART PREVIEW =====
function showPreview() {
  const img = document.getElementById('chartPreview');
  const name = document.getElementById('chartFilename');
  img.src = uploadedImage;
  name.textContent = uploadedFilename;
}

function replaceChart() {
  resetApp();
}

// ===== TIMEFRAME DETECTION =====
async function autoDetectTimeframe() {
  const status = document.getElementById('tfStatus');
  const result = document.getElementById('tfResult');
  status.textContent = 'Detecting timeframe...';
  result.style.display = 'none';

  try {
    const r = await fetch('/api/detect-timeframe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image: uploadedImage })
    });
    const data = await r.json();

    if (data.error) {
      status.textContent = 'Detection failed — choose manually';
      return;
    }

    result.style.display = 'block';
    result.innerHTML = `
      <strong>${data.timeframe}</strong> detected with <strong>${data.confidence}%</strong> confidence
      ${data.instrument !== 'Unknown' ? ` • Instrument: ${data.instrument}` : ''}
      <br><em style="color:var(--text-muted);font-size:0.8rem">${data.evidence}</em>
    `;

    if (data.timeframe && data.timeframe !== 'Unknown') {
      document.getElementById('timeframeSelect').value = data.timeframe;
    }
    if (data.instrument && data.instrument !== 'Unknown') {
      document.getElementById('instrumentInput').value = data.instrument;
    }

    status.textContent = `Detected: ${data.timeframe}`;
  } catch {
    status.textContent = 'Detection failed — choose manually';
  }
}

function showManualTimeframe() {
  document.getElementById('tfResult').style.display = 'none';
  document.getElementById('tfStatus').textContent = 'Manual selection';
}

// ===== ANALYSIS =====
async function runAnalysis() {
  const tf = document.getElementById('timeframeSelect').value;
  const instrument = document.getElementById('instrumentInput').value.trim();
  const price = document.getElementById('priceInput').value.trim();

  if (!uploadedImage) {
    showError('No chart', 'Please upload a chart first.');
    return;
  }
  if (!tf) {
    showError('No timeframe', 'Please select a timeframe.');
    return;
  }

  // Show loading
  document.getElementById('btnAnalyze').style.display = 'none';
  document.getElementById('btnAnalyzeLoading').style.display = 'flex';
  hideError();

  goToStep(3);

  // Show loading in results panel
  document.getElementById('analysisLoading').style.display = 'block';
  document.getElementById('resultsContent').style.display = 'none';

  try {
    const r = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        image: uploadedImage,
        timeframe: tf,
        instrument: instrument || undefined,
        currentPrice: price || undefined
      })
    });
    const data = await r.json();

    document.getElementById('analysisLoading').style.display = 'none';

    if (data.error) {
      showError('Analysis unavailable', data.error);
      document.getElementById('btnAnalyze').style.display = 'block';
      document.getElementById('btnAnalyzeLoading').style.display = 'none';
      goToStep(2);
      return;
    }

    showDemoWarning(data._demo);
    renderResults(data);
    document.getElementById('resultsContent').style.display = 'block';

    // Mark step 3 as done
    markStepDone(3);

  } catch (e) {
    document.getElementById('analysisLoading').style.display = 'none';
    showError('Network error', 'Failed to reach the server. Please try again.');
    document.getElementById('btnAnalyze').style.display = 'block';
    document.getElementById('btnAnalyzeLoading').style.display = 'none';
    goToStep(2);
  }
}

// ===== RENDER RESULTS =====
function renderResults(data) {
  // Bias card
  const biasCard = document.getElementById('biasCard');
  biasCard.className = 'bias-card ' + (data.bias || 'neutral').toLowerCase();
  document.getElementById('biasLabel').textContent = data.bias || 'NEUTRAL';
  document.getElementById('biasConfidence').textContent = `${data.confidence || 50}% confidence`;

  // Info
  document.getElementById('resInstrument').textContent = data.instrument || '—';
  document.getElementById('resTimeframe').textContent = data.timeframe || '—';
  document.getElementById('resPrice').textContent = data.currentPrice || '—';

  // Levels
  document.getElementById('resEntryLow').textContent = data.entryLow || '—';
  document.getElementById('resEntryHigh').textContent = data.entryHigh || '—';
  document.getElementById('resStopLoss').textContent = data.stopLoss || '—';
  document.getElementById('resTp1').textContent = data.tp1 || '—';
  document.getElementById('resTp2').textContent = data.tp2 || '—';
  document.getElementById('resRR').textContent = data.riskReward || '—';
  document.getElementById('resHorizon').textContent = data.horizon || '—';

  // Summary
  document.getElementById('resSummary').textContent = data.summary || 'No summary available.';

  // Invalidation
  document.getElementById('resInvalidation').textContent = data.invalidation || '—';

  // Reasons
  const reasonsList = document.getElementById('resReasons');
  reasonsList.innerHTML = '';
  (data.reasons || []).forEach(r => {
    const li = document.createElement('li');
    li.textContent = r;
    reasonsList.appendChild(li);
  });

  // Warnings
  const warnCard = document.getElementById('warningsCard');
  const warnList = document.getElementById('resWarnings');
  warnList.innerHTML = '';
  const warnings = data.warnings || [];
  if (warnings.length > 0) {
    warnCard.style.display = 'block';
    warnings.forEach(w => {
      const li = document.createElement('li');
      li.textContent = w;
      warnList.appendChild(li);
    });
  } else {
    warnCard.style.display = 'none';
  }
}

function showDemoWarning(isDemo) {
  document.getElementById('demoWarning').style.display = isDemo ? 'block' : 'none';
}

// ===== NAVIGATION =====
function goToStep(step) {
  currentStep = step;
  document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
  document.getElementById(`panel${step}`).classList.add('active');

  // Update steps bar
  document.querySelectorAll('.step-indicator').forEach((el, i) => {
    el.classList.remove('active', 'done');
    if (i + 1 === step) el.classList.add('active');
    if (i + 1 < step) el.classList.add('done');
  });

  // Update sidebar
  document.querySelectorAll('.flow-step').forEach((el, i) => {
    el.classList.remove('active', 'done');
    if (i + 1 === step) el.classList.add('active');
    if (i + 1 < step) el.classList.add('done');
  });

  // Show new chart button after step 1
  document.getElementById('btnNewChart').style.display = step > 1 ? 'block' : 'none';

  // Reset analyze buttons when going to step 2
  if (step === 2) {
    document.getElementById('btnAnalyze').style.display = 'block';
    document.getElementById('btnAnalyzeLoading').style.display = 'none';
  }
}

function markStepDone(step) {
  const flowStep = document.getElementById(`flowStep${step}`);
  if (flowStep) {
    flowStep.classList.remove('active');
    flowStep.classList.add('done');
  }
}

function updateUI() {
  goToStep(1);
}

// ===== RESET =====
function resetApp() {
  uploadedImage = null;
  uploadedFilename = '';
  currentStep = 1;
  document.getElementById('timeframeSelect').value = '5m';
  document.getElementById('instrumentInput').value = '';
  document.getElementById('priceInput').value = '';
  document.getElementById('errorBox').style.display = 'none';
  document.getElementById('resultsContent').style.display = 'none';
  document.getElementById('demoWarning').style.display = 'none';
  document.getElementById('analysisLoading').style.display = 'none';

  // Reset flow steps
  document.querySelectorAll('.flow-step').forEach((el, i) => {
    el.classList.remove('active', 'done');
    if (i === 0) el.classList.add('active');
  });

  goToStep(1);
}

// ===== ERROR HANDLING =====
function showError(title, msg) {
  document.getElementById('errorTitle').textContent = title;
  document.getElementById('errorMsg').textContent = msg;
  document.getElementById('errorBox').style.display = 'block';
}

function hideError() {
  document.getElementById('errorBox').style.display = 'none';
}
