import React, { useEffect, useState } from 'react';
import Peer from 'peerjs';
import './App.css';

interface Device {
  id: string;
  connected: boolean;
}

function App() {
  const [peer, setPeer] = useState<Peer | null>(null);
  const [devices, setDevices] = useState<Device[]>([]);
  const [myPeerId, setMyPeerId] = useState<string>('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  useEffect(() => {
    // Initialize PeerJS connection
    const newPeer = new Peer();
    
    newPeer.on('open', (id) => {
      setMyPeerId(id);
      setPeer(newPeer);
    });

    newPeer.on('connection', (conn) => {
      conn.on('data', (data: any) => {
        if (data.type === 'file') {
          // Handle incoming file
          const blob = new Blob([data.file]);
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = data.fileName;
          a.click();
          URL.revokeObjectURL(url);
        }
      });
    });

    return () => {
      newPeer.destroy();
    };
  }, []);

  const connectToPeer = (remotePeerId: string) => {
    if (!peer) return;
    
    const conn = peer.connect(remotePeerId);
    conn.on('open', () => {
      setDevices(prev => [...prev, { id: remotePeerId, connected: true }]);
    });
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
    }
  };

  const sendFile = (targetPeerId: string) => {
    if (!peer || !selectedFile) return;

    const conn = peer.connect(targetPeerId);
    conn.on('open', () => {
      const reader = new FileReader();
      reader.onload = (e) => {
        conn.send({
          type: 'file',
          file: e.target?.result,
          fileName: selectedFile.name
        });
      };
      reader.readAsArrayBuffer(selectedFile);
    });
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>Network File Sharing</h1>
        <p>Your ID: {myPeerId}</p>
      </header>
      
      <main className="App-main">
        <div className="connect-section">
          <h2>Connect to Device</h2>
          <input
            type="text"
            placeholder="Enter Peer ID"
            onChange={(e) => connectToPeer(e.target.value)}
          />
        </div>

        <div className="devices-section">
          <h2>Connected Devices</h2>
          <ul>
            {devices.map((device) => (
              <li key={device.id}>
                {device.id}
                {device.connected && (
                  <button onClick={() => sendFile(device.id)}>Send File</button>
                )}
              </li>
            ))}
          </ul>
        </div>

        <div className="file-section">
          <h2>File Sharing</h2>
          <input
            type="file"
            onChange={handleFileSelect}
          />
          {selectedFile && (
            <p>Selected file: {selectedFile.name}</p>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
