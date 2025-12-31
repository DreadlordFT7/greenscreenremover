let images = [];
let isReady = false;

function onOpenCvReady() {
    console.log('OpenCV.js siap!');
    isReady = true;
}

document.getElementById('tolerance').addEventListener('input', (e) => {
    document.getElementById('tolerance-value').textContent = e.target.value;
});

const dropzone = document.getElementById('dropzone');
dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('active');
});

dropzone.addEventListener('dragleave', () => {
    dropzone.classList.remove('active');
});

dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('active');

    const files = e.dataTransfer.files;
    for (let file of files) {
        if (file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = (event) => {
                const img = new Image();
                img.onload = () => {
                    images.push(img);
                    showPreview(img);
                };
                img.src = event.target.result;
            };
            reader.readAsDataURL(file);
        }
    }
});

function showPreview(img) {
    const preview = document.getElementById('preview');
    const imgEl = document.createElement('img');
    imgEl.src = img.src;
    preview.appendChild(imgEl);
}

function clearImages() {
    images = [];
    document.getElementById('preview').innerHTML = '';
}

async function processImages() {
    if (!isReady) {
        alert('OpenCV.js belum siap. Tunggu sebentar...');
        return;
    }

    if (!images.length) {
        alert("Upload dulu gambarnya!");
        return;
    }

    const zip = new JSZip();
    const tolerance = parseInt(document.getElementById('tolerance').value);

    for (let i = 0; i < images.length; i++) {
        const img = images[i];
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);

        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;

        const toleranceFactor = tolerance / 100;

        for (let j = 0; j < data.length; j += 4) {
            const r = data[j];
            const g = data[j + 1];
            const b = data[j + 2];

            // Chroma key sederhana: hapus hijau
            if (g > r * (1.5 - toleranceFactor) && g > b * (1.5 - toleranceFactor) && g > 100) {
                data[j + 3] = 0; // Alpha = 0 (transparan)
            }
        }

        ctx.putImageData(imageData, 0, 0);

        canvas.toBlob((blob) => {
            zip.file(`processed_${i + 1}.png`, blob);

            if (i === images.length - 1) {
                zip.generateAsync({ type: 'blob' }).then((content) => {
                    const link = document.createElement('a');
                    link.href = URL.createObjectURL(content);
                    link.download = `processed_images_${new Date().toISOString().slice(0, 10)}.zip`;
                    link.click();
                });
            }
        }, 'image/png');
    }
}