import { useState, useRef, useEffect } from 'react';
import { UploadCloud, Download, Loader2, PenTool, Activity } from 'lucide-react';
import { generateSVGLines, generateMathSVG } from './vectorizer';

function App() {
  const [sourceMode, setSourceMode] = useState('image'); // 'image' or 'math'
  
  const [image, setImage] = useState(null);
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
  const [lines, setLines] = useState([]);
  const [isGenerating, setIsGenerating] = useState(false);

  // Image Controls
  const [mode, setMode] = useState('independent');
  const [lineCount, setLineCount] = useState(3000);
  const [lineLength, setLineLength] = useState(10);
  const [darknessThreshold, setDarknessThreshold] = useState(0.1);
  const [opacityPerLine, setOpacityPerLine] = useState(0.5);
  const [invertColors, setInvertColors] = useState(false);
  const [lineAngleMode, setLineAngleMode] = useState('random');
  const [fixedAngle, setFixedAngle] = useState(45);
  const [rowSpacing, setRowSpacing] = useState(10);
  const [maxAmplitude, setMaxAmplitude] = useState(20);
  const [xenakisWaveStyle, setXenakisWaveStyle] = useState('random');

  // Math Controls
  const [mathAlgo, setMathAlgo] = useState('topography');
  const [mathResolution, setMathResolution] = useState(5000);
  const [mathScale, setMathScale] = useState(250);
  
  // Lissajous
  const [lissFreqX, setLissFreqX] = useState(3);
  const [lissFreqY, setLissFreqY] = useState(2);
  const [lissPhase, setLissPhase] = useState(Math.PI / 2);
  
  // Harmonograph
  const [harmF1, setHarmF1] = useState(2.01);
  const [harmF2, setHarmF2] = useState(3);
  const [harmF3, setHarmF3] = useState(3);
  const [harmF4, setHarmF4] = useState(2);
  const [harmD, setHarmD] = useState(0.005);
  
  // Topography
  const [topoRows, setTopoRows] = useState(80);
  const [topoAmp, setTopoAmp] = useState(40);
  const [topoFreq, setTopoFreq] = useState(0.02);
  
  // Thomas Attractor
  const [thomasB, setThomasB] = useState(0.19);
  const [thomasDt, setThomasDt] = useState(0.05);
  const [thomasProj, setThomasProj] = useState(0);

  // Moire
  const [moirePhaseStep, setMoirePhaseStep] = useState(0.5);
  const [moireSpread, setMoireSpread] = useState(300);

  const canvasRef = useRef(null);
  const svgRef = useRef(null);

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const MAX_WIDTH = 800;
        let w = img.width;
        let h = img.height;
        if (w > MAX_WIDTH) {
          h = Math.floor((h * MAX_WIDTH) / w);
          w = MAX_WIDTH;
        }

        setImageSize({ width: w, height: h });

        const canvas = canvasRef.current;
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        
        setImage(canvas.toDataURL());
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  const handleGenerate = () => {
    if (sourceMode === 'image' && !image) return;
    setIsGenerating(true);

    setTimeout(() => {
      try {
        let resultLines = [];
        if (sourceMode === 'image') {
          const canvas = canvasRef.current;
          const ctx = canvas.getContext('2d');
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

          resultLines = generateSVGLines(imageData, {
            mode,
            lineCount: parseInt(lineCount),
            lineLength: parseInt(lineLength),
            darknessThreshold: parseFloat(darknessThreshold),
            opacityPerLine: parseFloat(opacityPerLine),
            invertColors,
            lineAngleMode,
            fixedAngle: parseFloat(fixedAngle),
            rowSpacing: parseInt(rowSpacing),
            maxAmplitude: parseInt(maxAmplitude),
            xenakisWaveStyle,
          });
        } else {
          resultLines = generateMathSVG(1700, 1100, {
            algo: mathAlgo,
            resolution: parseInt(mathResolution),
            freqX: parseFloat(lissFreqX),
            freqY: parseFloat(lissFreqY),
            phase: parseFloat(lissPhase),
            scale: parseFloat(mathScale),
            f1: parseFloat(harmF1),
            f2: parseFloat(harmF2),
            f3: parseFloat(harmF3),
            f4: parseFloat(harmF4),
            d1: parseFloat(harmD),
            d2: parseFloat(harmD),
            d3: parseFloat(harmD),
            d4: parseFloat(harmD),
            rows: parseInt(topoRows),
            amplitude: parseFloat(topoAmp),
            frequency: parseFloat(topoFreq),
            b: parseFloat(thomasB),
            dt: parseFloat(thomasDt),
            projAngle: parseFloat(thomasProj),
            phaseStep: parseFloat(moirePhaseStep),
            envelopeSpread: parseFloat(moireSpread)
          });
        }
        setLines(resultLines);
      } catch (err) {
        console.error("Error generating SVG:", err);
      } finally {
        setIsGenerating(false);
      }
    }, 50);
  };

  // Auto-regenerate
  useEffect(() => {
    handleGenerate();
  }, [
    sourceMode, image,
    mode, lineCount, lineLength, darknessThreshold, opacityPerLine, invertColors, lineAngleMode, fixedAngle, rowSpacing, maxAmplitude, xenakisWaveStyle,
    mathAlgo, mathResolution, mathScale, lissFreqX, lissFreqY, lissPhase, harmF1, harmF2, harmF3, harmF4, harmD, topoRows, topoAmp, topoFreq, thomasB, thomasDt, thomasProj, moirePhaseStep, moireSpread
  ]);

  const handleDownload = () => {
    if (!svgRef.current) return;
    const svgData = new XMLSerializer().serializeToString(svgRef.current);
    const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'plotter-art.svg';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const currentWidth = sourceMode === 'math' ? 1700 : imageSize.width;
  const currentHeight = sourceMode === 'math' ? 1100 : imageSize.height;

  return (
    <div className="app-container">
      <div className="sidebar">
        <h1><PenTool className="text-accent" /> Vector Plotter</h1>
        
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '2rem' }}>
          <button 
            className={`btn ${sourceMode === 'image' ? 'btn-primary' : ''}`} 
            style={{ marginTop: 0, flex: 1, padding: '0.5rem' }}
            onClick={() => setSourceMode('image')}
          >
            Image Trace
          </button>
          <button 
            className={`btn ${sourceMode === 'math' ? 'btn-primary' : ''}`} 
            style={{ marginTop: 0, flex: 1, padding: '0.5rem' }}
            onClick={() => setSourceMode('math')}
          >
            Generative Math
          </button>
        </div>

        {sourceMode === 'image' ? (
          <>
            <div className="file-upload">
              <UploadCloud size={32} />
              <span>Click to upload image</span>
              <input type="file" accept="image/*" onChange={handleFileUpload} />
            </div>

            <div className="control-group">
              <label>Drawing Mode</label>
              <select value={mode} onChange={(e) => setMode(e.target.value)}>
                <option value="independent">Independent Strokes (Hatching)</option>
                <option value="continuous">Continuous Path (String Art)</option>
                <option value="xenakis">Xenakis Sweep (Continuous)</option>
              </select>
            </div>

            {mode === 'independent' && (
              <>
                <div className="control-group">
                  <label>Stroke Angle Mode</label>
                  <select value={lineAngleMode} onChange={(e) => setLineAngleMode(e.target.value)}>
                    <option value="random">Random</option>
                    <option value="fixed">Fixed Angle</option>
                    <option value="clusters">Clusters (Shape-based)</option>
                  </select>
                </div>
                
                {lineAngleMode === 'fixed' && (
                  <div className="control-group">
                    <label>
                      Angle <span className="val-display">{fixedAngle}°</span>
                    </label>
                    <input 
                      type="range" min="0" max="360" step="1" 
                      value={fixedAngle} 
                      onChange={(e) => setFixedAngle(e.target.value)} 
                    />
                  </div>
                )}
              </>
            )}

            {mode === 'xenakis' && (
              <>
                <div className="control-group">
                  <label>Wave Style</label>
                  <select value={xenakisWaveStyle} onChange={(e) => setXenakisWaveStyle(e.target.value)}>
                    <option value="random">Random Scribble (Mycenae Alpha)</option>
                    <option value="sine">Sine Oscillator (eua'on)</option>
                  </select>
                </div>
                
                <div className="control-group">
                  <label>
                    Row Spacing <span className="val-display">{rowSpacing}px</span>
                  </label>
                  <input 
                    type="range" min="2" max="50" step="1" 
                    value={rowSpacing} 
                    onChange={(e) => setRowSpacing(e.target.value)} 
                  />
                </div>

                <div className="control-group">
                  <label>
                    Max Amplitude <span className="val-display">{maxAmplitude}</span>
                  </label>
                  <input 
                    type="range" min="2" max="100" step="1" 
                    value={maxAmplitude} 
                    onChange={(e) => setMaxAmplitude(e.target.value)} 
                  />
                </div>
              </>
            )}

            {mode !== 'xenakis' && (
              <>
                <div className="control-group">
                  <label>
                    Number of Lines <span className="val-display">{lineCount}</span>
                  </label>
                  <input 
                    type="range" min="100" max="20000" step="100" 
                    value={lineCount} 
                    onChange={(e) => setLineCount(e.target.value)} 
                  />
                </div>

                <div className="control-group">
                  <label>
                    Line Length <span className="val-display">{lineLength}px</span>
                  </label>
                  <input 
                    type="range" min="2" max="100" step="1" 
                    value={lineLength} 
                    onChange={(e) => setLineLength(e.target.value)} 
                  />
                </div>
              </>
            )}

            <div className="control-group">
              <label>
                Darkness Threshold <span className="val-display">{darknessThreshold}</span>
              </label>
              <input 
                type="range" min="0" max="0.8" step="0.05" 
                value={darknessThreshold} 
                onChange={(e) => setDarknessThreshold(e.target.value)} 
              />
            </div>

            <div className="control-group">
              <label>
                Stroke Opacity (Visual Only) <span className="val-display">{opacityPerLine}</span>
              </label>
              <input 
                type="range" min="0.1" max="1.0" step="0.1" 
                value={opacityPerLine} 
                onChange={(e) => setOpacityPerLine(e.target.value)} 
              />
            </div>

            <div className="control-group" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <input 
                type="checkbox" 
                id="invertColors"
                checked={invertColors}
                onChange={(e) => setInvertColors(e.target.checked)}
                style={{ width: '1.2rem', height: '1.2rem', accentColor: 'var(--accent)' }}
              />
              <label htmlFor="invertColors" style={{ marginBottom: 0, cursor: 'pointer' }}>
                Invert Colors Before Processing
              </label>
            </div>
          </>
        ) : (
          <>
            <div className="control-group">
              <label>Generative Algorithm</label>
              <select value={mathAlgo} onChange={(e) => setMathAlgo(e.target.value)}>
                <option value="topography">Sine Topography (Joy Division)</option>
                <option value="harmonograph">Harmonograph (Dense Spirals)</option>
                <option value="lissajous">Lissajous Curves (Loops)</option>
                <option value="thomas">Thomas Cyclically Symmetric Attractor</option>
                <option value="moire">Moiré Topography</option>
              </select>
            </div>

            <div className="control-group">
              <label>Global Zoom / Scale <span className="val-display">{mathScale}</span></label>
              <input type="range" min="10" max="1500" step="10" value={mathScale} onChange={(e) => setMathScale(e.target.value)} />
            </div>

            {mathAlgo === 'topography' && (
              <>
                <div className="control-group">
                  <label>Rows <span className="val-display">{topoRows}</span></label>
                  <input type="range" min="10" max="200" step="1" value={topoRows} onChange={(e) => setTopoRows(e.target.value)} />
                </div>
                <div className="control-group">
                  <label>Amplitude <span className="val-display">{topoAmp}</span></label>
                  <input type="range" min="5" max="150" step="1" value={topoAmp} onChange={(e) => setTopoAmp(e.target.value)} />
                </div>
                <div className="control-group">
                  <label>Frequency <span className="val-display">{topoFreq}</span></label>
                  <input type="range" min="0.005" max="0.1" step="0.005" value={topoFreq} onChange={(e) => setTopoFreq(e.target.value)} />
                </div>
              </>
            )}

            {mathAlgo === 'harmonograph' && (
              <>
                <div className="control-group">
                  <label>Freq 1 <span className="val-display">{harmF1}</span></label>
                  <input type="range" min="1" max="10" step="0.01" value={harmF1} onChange={(e) => setHarmF1(e.target.value)} />
                </div>
                <div className="control-group">
                  <label>Freq 2 <span className="val-display">{harmF2}</span></label>
                  <input type="range" min="1" max="10" step="0.01" value={harmF2} onChange={(e) => setHarmF2(e.target.value)} />
                </div>
                <div className="control-group">
                  <label>Freq 3 <span className="val-display">{harmF3}</span></label>
                  <input type="range" min="1" max="10" step="0.01" value={harmF3} onChange={(e) => setHarmF3(e.target.value)} />
                </div>
                <div className="control-group">
                  <label>Freq 4 <span className="val-display">{harmF4}</span></label>
                  <input type="range" min="1" max="10" step="0.01" value={harmF4} onChange={(e) => setHarmF4(e.target.value)} />
                </div>
                <div className="control-group">
                  <label>Damping <span className="val-display">{harmD}</span></label>
                  <input type="range" min="0.001" max="0.02" step="0.001" value={harmD} onChange={(e) => setHarmD(e.target.value)} />
                </div>
                <div className="control-group">
                  <label>Resolution (Lines) <span className="val-display">{mathResolution}</span></label>
                  <input type="range" min="1000" max="20000" step="1000" value={mathResolution} onChange={(e) => setMathResolution(e.target.value)} />
                </div>
              </>
            )}

            {mathAlgo === 'lissajous' && (
              <>
                <div className="control-group">
                  <label>Freq X <span className="val-display">{lissFreqX}</span></label>
                  <input type="range" min="1" max="20" step="1" value={lissFreqX} onChange={(e) => setLissFreqX(e.target.value)} />
                </div>
                <div className="control-group">
                  <label>Freq Y <span className="val-display">{lissFreqY}</span></label>
                  <input type="range" min="1" max="20" step="1" value={lissFreqY} onChange={(e) => setLissFreqY(e.target.value)} />
                </div>
                <div className="control-group">
                  <label>Phase <span className="val-display">{Number(lissPhase).toFixed(2)}</span></label>
                  <input type="range" min="0" max="6.28" step="0.1" value={lissPhase} onChange={(e) => setLissPhase(parseFloat(e.target.value))} />
                </div>
                <div className="control-group">
                  <label>Resolution <span className="val-display">{mathResolution}</span></label>
                  <input type="range" min="500" max="5000" step="100" value={mathResolution} onChange={(e) => setMathResolution(e.target.value)} />
                </div>
              </>
            )}

            {mathAlgo === 'thomas' && (
              <>
                <div className="control-group">
                  <label>Dissipation (b) <span className="val-display">{thomasB}</span></label>
                  <input type="range" min="0.1" max="0.3" step="0.001" value={thomasB} onChange={(e) => setThomasB(e.target.value)} />
                </div>
                <div className="control-group">
                  <label>Time Step (dt) <span className="val-display">{thomasDt}</span></label>
                  <input type="range" min="0.01" max="0.2" step="0.01" value={thomasDt} onChange={(e) => setThomasDt(e.target.value)} />
                </div>
                <div className="control-group">
                  <label>Projection Angle <span className="val-display">{Number(thomasProj).toFixed(2)}</span></label>
                  <input type="range" min="0" max="6.28" step="0.1" value={thomasProj} onChange={(e) => setThomasProj(parseFloat(e.target.value))} />
                </div>
                <div className="control-group">
                  <label>Resolution (Lines) <span className="val-display">{mathResolution}</span></label>
                  <input type="range" min="1000" max="50000" step="1000" value={mathResolution} onChange={(e) => setMathResolution(e.target.value)} />
                </div>
              </>
            )}

            {mathAlgo === 'moire' && (
              <>
                <div className="control-group">
                  <label>Rows <span className="val-display">{topoRows}</span></label>
                  <input type="range" min="10" max="200" step="1" value={topoRows} onChange={(e) => setTopoRows(e.target.value)} />
                </div>
                <div className="control-group">
                  <label>Amplitude <span className="val-display">{topoAmp}</span></label>
                  <input type="range" min="5" max="150" step="1" value={topoAmp} onChange={(e) => setTopoAmp(e.target.value)} />
                </div>
                <div className="control-group">
                  <label>Frequency <span className="val-display">{topoFreq}</span></label>
                  <input type="range" min="0.005" max="0.1" step="0.005" value={topoFreq} onChange={(e) => setTopoFreq(e.target.value)} />
                </div>
                <div className="control-group">
                  <label>Phase Shift per Row <span className="val-display">{moirePhaseStep}</span></label>
                  <input type="range" min="0.01" max="1.0" step="0.01" value={moirePhaseStep} onChange={(e) => setMoirePhaseStep(e.target.value)} />
                </div>
                <div className="control-group">
                  <label>Moiré Spread (Envelope) <span className="val-display">{moireSpread}</span></label>
                  <input type="range" min="50" max="1000" step="10" value={moireSpread} onChange={(e) => setMoireSpread(e.target.value)} />
                </div>
              </>
            )}
          </>
        )}

        <button 
          className="btn btn-primary" 
          onClick={handleDownload}
          disabled={lines.length === 0 || isGenerating}
          style={{ marginTop: 'auto' }}
        >
          <Download size={20} /> Download SVG
        </button>
      </div>

      <div className="preview-area">
        {isGenerating && (
          <div className="generating-overlay">
            <Loader2 className="spinner" size={24} /> Generating...
          </div>
        )}
        
        {sourceMode === 'image' && !image && !isGenerating && (
          <div style={{ color: 'var(--text-secondary)', textAlign: 'center' }}>
            <UploadCloud size={48} style={{ opacity: 0.5, marginBottom: '1rem' }} />
            <p>Upload an image to preview SVG</p>
          </div>
        )}
        
        {sourceMode === 'math' && !isGenerating && lines.length === 0 && (
          <div style={{ color: 'var(--text-secondary)', textAlign: 'center' }}>
            <Activity size={48} style={{ opacity: 0.5, marginBottom: '1rem' }} />
            <p>Adjust math parameters to generate shapes</p>
          </div>
        )}

        {currentWidth > 0 && lines.length > 0 && (
          <div className="preview-container">
            <svg
              ref={svgRef}
              width="17in"
              height="11in"
              viewBox={`0 0 ${currentWidth} ${currentHeight}`}
              preserveAspectRatio="xMidYMid meet"
              xmlns="http://www.w3.org/2000/svg"
              style={{ background: 'white', maxWidth: '100%', height: 'auto' }}
            >
              {lines.map((item, i) => {
                if (Array.isArray(item)) {
                  return (
                    <polyline
                      key={i}
                      points={item.map(p => `${p.x},${p.y}`).join(' ')}
                      fill="none"
                      stroke="black"
                      strokeWidth="1"
                      strokeOpacity={sourceMode === 'image' ? opacityPerLine : 0.8}
                      vectorEffect="non-scaling-stroke"
                    />
                  );
                } else {
                  return (
                    <line
                      key={i}
                      x1={item.x1}
                      y1={item.y1}
                      x2={item.x2}
                      y2={item.y2}
                      stroke="black"
                      strokeWidth="1"
                      strokeOpacity={sourceMode === 'image' ? opacityPerLine : 0.8}
                      vectorEffect="non-scaling-stroke"
                    />
                  );
                }
              })}
            </svg>
          </div>
        )}
      </div>

      <canvas ref={canvasRef} style={{ display: 'none' }} />
    </div>
  );
}

export default App;
