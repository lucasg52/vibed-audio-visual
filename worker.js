// Worker State
let audioData = null; // Will hold the raw ArrayBuffer

self.onmessage = (e) => {
    const { command, payload } = e.data;

    if (command === 'LOAD_FILE') {
        // We receive the memory block. In a real app, you would parse the WAV headers here.
        audioData = payload.buffer;
        console.log(`Worker: Received ${audioData.byteLength} bytes of data.`);

        self.postMessage({ command: 'FILE_LOADED' });
    }

    if (command === 'GET_WAVEFORM_BINS') {
        if (!audioData) return;

        const { start, end, bins } = payload;
	// --- REAL PROCESSING ---
        // Assuming `audioData` is an ArrayBuffer containing raw PCM Float32 data.
        // (Note: If reading directly from a WAV file, you'd first strip the 44-byte WAV header 
        // and cast the data based on its bit-depth, e.g., Int16Array).
        
        const audioSamples = new Int16Array(audioData); 
        
        // Calculate how many audio samples fit into a single "bin" (pixel column)
        const samplesPerBin = Math.floor((end - start) / bins);
        
        // We need 2 values (min and max) per bin to draw a vertical line
        const resultBins = new Int16Array(bins * 2); 

        for (let i = 0; i < bins; i++) {
            let min = 1.0;  // Start ridiculously high
            let max = -1.0; // Start ridiculously low
            
            const binStart = start + (i * samplesPerBin);
            const binEnd = Math.min(binStart + samplesPerBin, end);

            // Iterate through every sample in this specific chunk of time
            for (let j = binStart; j < binEnd; j++) {
                const sample = audioSamples[j];
                if (sample < min) min = sample;
                if (sample > max) max = sample;
            }

            // Store the min and max interleaved: [min0, max0, min1, max1, ...]
            resultBins[i * 2] = min;
            resultBins[i * 2 + 1] = max;
        }

        console.log('Worker: Calculation complete. Transferring data back...');

        self.postMessage({
            command: 'WAVEFORM_BINS_RESULT',
            payload: { bins: resultBins }
        }, [resultBins.buffer]);
    }
};
