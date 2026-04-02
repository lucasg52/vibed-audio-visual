let audioData = null;

self.onmessage = (e) => {
    const { command, payload } = e.data;

    if (command === 'LOAD_FILE') {
        audioData = payload.buffer;
        self.postMessage({ command: 'FILE_LOADED' });
    }

    if (command === 'RENDER_WAVEFORM') {
        if (!audioData) return;

        const { start, end, bins, height } = payload;
        const audioSamples = new Int16Array(audioData); 
        const samplesPerBin = Math.floor((end - start) / bins);

        // 1. Create the off-screen drawing surface
        const offscreen = new OffscreenCanvas(bins, height);
        const ctx = offscreen.getContext('2d');
        
        ctx.fillStyle = '#0066cc'; // A nice waveform blue
        const centerY = height / 2;

        // 2. Calculate min/max and draw simultaneously
        const large = 1<<15 -1;
        for (let i = 0; i < bins; i++) {
            let min = large;
            let max = -large;
            
            const binStart = start + (i * samplesPerBin);
            const binEnd = Math.min(binStart + samplesPerBin, end);

            for (let j = binStart; j < binEnd; j++) {
                const sample = audioSamples[j];
                if (sample < min) min = sample;
                if (sample > max) max = sample;
            }

            // 3. Scale audio (-1.0 to 1.0) to canvas coordinates.
            // In canvas, Y=0 is the top, so positive audio peaks go UP (towards 0).
            const yTop = centerY - (max * centerY/large);
            const yBottom = centerY - (min * centerY/large);

            // 4. Draw a 1-pixel wide rectangle for this bin
            // fillRect(x, y, width, height)
            ctx.fillRect(i, yTop, 1, yBottom - yTop);
        }

        // 5. Freeze the canvas state into a highly optimized ImageBitmap
        const imageBitmap = offscreen.transferToImageBitmap();

        // 6. Transfer the image to the main thread
        self.postMessage({
            command: 'WAVEFORM_RENDERED',
            payload: { imageBitmap }
        }, [imageBitmap]); 
    }
};
