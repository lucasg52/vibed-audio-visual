const worker = new Worker('worker.js');

const uploadInput = document.getElementById('audioUpload');
const queryBtn = document.getElementById('queryBtn');
const startInput = document.getElementById('startSample');
const endInput = document.getElementById('endSample');
const numBinsInput = document.getElementById('numBins');

// Handle incoming messages from the Worker
worker.onmessage = (e) => {
    const { command, payload } = e.data;

    if (command === 'FILE_LOADED') {
        console.log('Main Thread: Worker confirmed file load.');
        queryBtn.disabled = false;
    }

    if (command === 'WAVEFORM_BINS_RESULT') {
        // payload.bins is a Float32Array. We now own this memory with zero-copy overhead.
        console.log(`Main Thread: Received ${payload.bins.length} bins!`, payload.bins);
    }
};

// 1. Send the file to the worker
uploadInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    console.log('Main Thread: Reading file into ArrayBuffer...');
    const arrayBuffer = await file.arrayBuffer();

    console.log('Main Thread: Sending ArrayBuffer to worker via Transferable...');
    
    // TRANSFERABLE MAGIC: We pass the arrayBuffer in the payload, 
    // AND in the second argument array. The Main Thread instantly loses access to it.
    worker.postMessage({
        command: 'LOAD_FILE',
        payload: { buffer: arrayBuffer }
    }, [arrayBuffer]); 
});

// 2. Query the worker for data
queryBtn.addEventListener('click', () => {
    const start = parseInt(startInput.value, 10);
    const end = parseInt(endInput.value, 10);
    const bins = parseInt(numBinsInput.value, 10);

    console.log(`Main Thread: Requesting bins (${start} to ${end})...`);
    worker.postMessage({
        command: 'GET_WAVEFORM_BINS',
        payload: { start, end, bins }
    });
});
