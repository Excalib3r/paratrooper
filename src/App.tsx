import { GameScene } from './components/GameScene'

function App() {
    return (
        <div style={{ width: '100%', height: '100%', position: 'absolute', inset: 0, overflow: 'hidden', backgroundColor: 'black' }}>
            <GameScene />
        </div>
    )
}

export default App
