import React, {useEffect, useState, useRef} from 'react';
import styles from './Home.module.css';
import {useNavigate} from "react-router-dom";
import {useAuthContext} from "../../../application/auth/UseContext.ts";

interface HomeProps {
    id: string;
    setID: (id:string) => void;
    name: string;
    setName: (name: string) => void;
}

const Home: React.FC<HomeProps> = ({ id, setID ,name, setName }) => {
    const auth = useAuthContext();
    const navigate = useNavigate();

    const [stream, setStream] = useState<MediaStream | null>(null);
    const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
    const [audioUrl, setAudioUrl] = useState<string | null>(null);
    const [isRecording, setIsRecording] = useState(false);
    const audioRef = useRef<HTMLAudioElement>(null);

    useEffect(() => {
        return () => {
            if (stream) {
                stream.getTracks().forEach(track => track.stop());
            }
        };
    }, [stream]);

    const handleStartRecording = async () => {
        try {
            const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
            setStream(audioStream);

            const recorder = new MediaRecorder(audioStream);
            setMediaRecorder(recorder);

            const chunks: Blob[] = [];

            recorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    chunks.push(event.data);
                }
            };

            recorder.onstop = () => {
                const audioBlob = new Blob(chunks, { type: 'audio/wav' });
                const url = URL.createObjectURL(audioBlob);
                setAudioUrl(url);
            };

            recorder.start();
            setIsRecording(true);

            // Записываем данные каждые 100 мс
            const interval = setInterval(() => {
                recorder.requestData();
            }, 100);

            return () => clearInterval(interval);
        } catch (error) {
            console.error("Error accessing microphone:", error);
        }
    };

    const handleStopRecording = () => {
        if (mediaRecorder && mediaRecorder.state !== 'inactive') {
            mediaRecorder.stop();
            setIsRecording(false);

            if (stream) {
                stream.getTracks().forEach(track => track.stop());
                setStream(null);
            }
        }
    };

    const handleLogout = async () => {
        try {
            await auth.authUseCase.logout();
            setName("");
            setID("");
            navigate("/login", { replace: true });
        } catch (error) {
            console.error("Logout failed:", error);
        }
    };

    return (
        <div className={styles.homeContainer}>
            <div className={styles.content}>
                <div className={styles.recordingSection}>
                    <button
                        className={styles.recordButton}
                        onClick={handleStartRecording}
                        disabled={isRecording}
                    >
                        {isRecording ? 'Recording...' : 'Start Recording'}
                    </button>
                    <button
                        className={styles.stopButton}
                        onClick={handleStopRecording}
                        disabled={!isRecording}
                    >
                        Stop Recording
                    </button>

                    {audioUrl && (
                        <div className={styles.audioPlayer}>
                            <h3>Your Recording:</h3>
                            <audio
                                ref={audioRef}
                                src={audioUrl}
                                controls
                            />
                            <a
                                href={audioUrl}
                                download="recording.wav"
                                className={styles.downloadButton}
                            >
                                Download Recording
                            </a>
                        </div>
                    )}
                </div>

                {name ? (
                    <>
                        <h1 className={styles.greeting}>
                            Welcome back, <span className={styles.username}>{name}</span>!
                        </h1>
                        <p className={styles.subtext}>{id ? (`Your personal ID: ${id}`) : ("Failed to get your id")}</p>
                        <p className={styles.subtext}>You're now authenticated and ready to go</p>
                        <button
                            onClick={handleLogout}
                            className={styles.logoutButton}
                        >
                            Sign Out
                        </button>
                    </>
                ) : (
                    <>
                        <h1 className={styles.greeting}>Welcome to our platform</h1>
                        <p className={styles.subtext}>Please sign in to access your account</p>
                        <div className={styles.features}>
                            <div className={styles.featureCard}>
                                <h3>Secure</h3>
                                <p>Your data is protected with encryption</p>
                            </div>
                            <div className={styles.featureCard}>
                                <h3>Fast</h3>
                                <p>Lightning fast performance</p>
                            </div>
                            <div className={styles.featureCard}>
                                <h3>Reliable</h3>
                                <p>99.9% uptime guarantee</p>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default Home;