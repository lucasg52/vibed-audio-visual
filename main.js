const worker = new Worker('worker.js');

const uploadInput = document.getElementById('audioUpload');
const queryBtn = document.getElementById('queryBtn');
const startInput = document.getElementById('startSample');
const endInput = document.getElementById('endSample');
const numBinsInput = document.getElementById('numBins');

// The high-performance rendering context
const canvas = document.getElementById('waveformCanvas');
const ctx = canvas.getContext('bitmaprenderer');

worker.onmessage = (e) => {
    const { command, payload } = e.data;

    if (command === 'FILE_LOADED') {
        console.log('Main Thread: Worker confirmed file load.');
        queryBtn.disabled = false;
    }

    if (command === 'WAVEFORM_RENDERED') {
        // Update the canvas DOM element's width to match the newly rendered bitmap
        canvas.width = payload.imageBitmap.width;
        
        // Zero-copy transfer of the image to the screen
        ctx.transferFromImageBitmap(payload.imageBitmap);
        console.log('Main Thread: Waveform painted to screen!');
    }
};

uploadInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const arrayBuffer = await file.arrayBuffer();
    
    worker.postMessage({
        command: 'LOAD_FILE',
        payload: { buffer: arrayBuffer }
    }, [arrayBuffer]); 
});

queryBtn.addEventListener('click', () => {
    const start = parseInt(startInput.value, 10);
    const end = parseInt(endInput.value, 10);
    const bins = parseInt(numBinsInput.value, 10);

    // We pass the canvas height so the worker knows how to scale the drawing
    worker.postMessage({
        command: 'RENDER_WAVEFORM',
        payload: { start, end, bins, height: 400 }
    });
});
