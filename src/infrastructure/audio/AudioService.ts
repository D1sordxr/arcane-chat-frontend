export class AudioService {
    private stream: MediaStream | null = null;
    private mediaRecorder: MediaRecorder | null = null;
    private audioChunks: Blob[] = [];
    private audioUrl: string | null = null;
    private recordingInterval: number | null = null; // : NodeJS.Timeout | null

    async startRecording(): Promise<void> {
        try {
            this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            this.mediaRecorder = new MediaRecorder(this.stream);
            this.audioChunks = [];

            this.mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    this.audioChunks.push(event.data);
                }
            };

            this.mediaRecorder.onstop = () => {
                const audioBlob = new Blob(this.audioChunks, { type: 'audio/wav' });
                this.audioUrl = URL.createObjectURL(audioBlob);
            };

            this.mediaRecorder.start();

            this.recordingInterval = setInterval(() => {
                this.mediaRecorder?.requestData();
            }, 100);
        } catch (error) {
            console.error("Error accessing microphone:", error);
            throw error;
        }
    }

    stopRecording(): { url: string; blob: Blob } | null {
        if (this.recordingInterval) {
            clearInterval(this.recordingInterval);
            this.recordingInterval = null;
        }

        if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
            this.mediaRecorder.stop();

            if (this.stream) {
                this.stream.getTracks().forEach(track => track.stop());
                this.stream = null;
            }
        }

        if (this.audioUrl) {
            const blob = new Blob(this.audioChunks, { type: 'audio/wav' });
            return { url: this.audioUrl, blob };
        }

        return null;
    }

    cleanup() {
        if (this.recordingInterval) {
            clearInterval(this.recordingInterval);
        }
        if (this.stream) {
            this.stream.getTracks().forEach(track => track.stop());
        }
        if (this.audioUrl) {
            URL.revokeObjectURL(this.audioUrl);
        }
    }
}