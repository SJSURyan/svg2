export function generateMathSVG(width, height, options) {
  const { algo, resolution, ...params } = options;
  const paths = []; // Array of polylines, where each polyline is an array of {x, y}
  const cx = width / 2;
  const cy = height / 2;

  if (algo === 'lissajous') {
    const { freqX, freqY, phase, scale } = params;
    let path = [];
    for (let i = 0; i <= resolution; i++) {
      let t = (i / resolution) * Math.PI * 2;
      let x = cx + Math.sin(t * freqX) * scale;
      let y = cy + Math.sin(t * freqY + phase) * scale;
      path.push({ x, y });
    }
    paths.push(path);
  } else if (algo === 'harmonograph') {
    const { f1, f2, f3, f4, d1, d2, d3, d4, scale } = params;
    let path = [];
    let getPoint = (t) => {
      let x = scale * (Math.sin(t * f1) * Math.exp(-d1 * t) + Math.sin(t * f2) * Math.exp(-d2 * t));
      let y = scale * (Math.sin(t * f3) * Math.exp(-d3 * t) + Math.sin(t * f4) * Math.exp(-d4 * t));
      return { x: cx + x, y: cy + y };
    };
    let maxT = 150; 
    for (let i = 0; i <= resolution; i++) {
      let t = (i / resolution) * maxT;
      path.push(getPoint(t));
    }
    paths.push(path);
  } else if (algo === 'topography') {
    const { rows, amplitude, frequency, scale } = params;
    const rowHeight = height / (rows + 2);
    for (let r = 1; r <= rows; r++) {
      let path = [];
      let baseY = r * rowHeight;
      for (let x = 2; x <= width; x += 4) {
        let val = Math.sin(x * frequency + r) * 0.5 + Math.sin(x * frequency * 2.3 - r * 0.5) * 0.5;
        let edgeDist = Math.sin((x / width) * Math.PI); 
        let py = baseY - (val * amplitude * edgeDist);
        
        // Apply global scale (zoom) relative to center
        let zoom = scale / 500;
        let scaledX = cx + (x - cx) * zoom;
        let scaledY = cy + (py - cy) * zoom;
        
        path.push({ x: scaledX, y: scaledY });
      }
      paths.push(path);
    }
  } else if (algo === 'moire') {
    const { rows, amplitude, frequency, phaseStep, envelopeSpread, scale } = params;
    // Compress rows slightly so they fit inside the canvas when expanded
    const rowHeight = (height * 0.8) / (rows + 1); 
    const startY = height * 0.1;
    
    for (let r = 1; r <= rows; r++) {
      let path = [];
      let baseY = startY + r * rowHeight;
      let phaseOffset = r * phaseStep;
      for (let x = 0; x <= width; x += 4) {
        let dist = x - cx;
        // 1. Gaussian Envelope: Creates a beautiful "concave" trumpet/flare at the edges
        let envelope = Math.exp(-(dist * dist) / (2 * envelopeSpread * envelopeSpread));
        
        // 2. Base spreading: lines converge at cy at the edges, and spread to baseY in the center
        let currentBaseY = cy + (baseY - cy) * envelope;

        // 3. Compound Waves: Adds a secondary, opposing frequency for a vastly more interesting Moiré
        let wave1 = Math.sin(x * frequency + phaseOffset);
        let wave2 = Math.sin(x * frequency * 1.8 - phaseOffset * 1.2) * 0.5;
        let val = wave1 + wave2;

        let py = currentBaseY - (val * amplitude * envelope);
        
        // Apply global scale (zoom) relative to center
        let zoom = scale / 500;
        let scaledX = cx + (x - cx) * zoom;
        let scaledY = cy + (py - cy) * zoom;
        
        path.push({ x: scaledX, y: scaledY });
      }
      paths.push(path);
    }
  } else if (algo === 'thomas') {
    const { b, dt, scale, projAngle } = params;
    let path = [];
    let x = 0.1; let y = 0; let z = 0;
    
    for (let i = 0; i < 1000; i++) {
      let dx = Math.sin(y) - b * x;
      let dy = Math.sin(z) - b * y;
      let dz = Math.sin(x) - b * z;
      x += dx * dt; y += dy * dt; z += dz * dt;
    }

    const project = (x, y, z) => {
      const cosA = Math.cos(projAngle);
      const sinA = Math.sin(projAngle);
      let px = x * cosA - y * sinA;
      let py = x * sinA + y * cosA;
      py = py * 0.7 - z * 0.7;
      return { x: cx + px * scale, y: cy + py * scale };
    };

    for (let i = 0; i <= resolution; i++) {
      let dx = Math.sin(y) - b * x;
      let dy = Math.sin(z) - b * y;
      let dz = Math.sin(x) - b * z;
      x += dx * dt; y += dy * dt; z += dz * dt;
      path.push(project(x, y, z));
    }
    paths.push(path);
  }

  return paths;
}

export function generateSVGLines(imageData, options) {
  const { width, height, data } = imageData;
  const {
    mode, // 'independent' or 'continuous'
    lineCount,
    lineLength,
    darknessThreshold, // 0.0 to 1.0 (cutoff for considering a pixel)
    opacityPerLine, // How much "darkness" one line removes
    lineAngleMode, // 'random' or 'crosshatch' or 'fixed' or 'clusters'
    fixedAngle,
    invertColors,
    rowSpacing,
    maxAmplitude,
    xenakisWaveStyle,
  } = options;

  // Create a 2D array of darkness values
  // 0.0 = white (no lines needed), 1.0 = black (needs many lines)
  const darkness = new Float32Array(width * height);
  for (let i = 0; i < width * height; i++) {
    const r = data[i * 4];
    const g = data[i * 4 + 1];
    const b = data[i * 4 + 2];
    // Luminance formula
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255.0;
    // Invert so black is 1.0 (or keep lum if user chose invertColors)
    let dark = invertColors ? lum : 1.0 - lum;
    if (dark < darknessThreshold) dark = 0;
    darkness[i] = dark;
  }

  const getDarkness = (x, y) => {
    if (x < 0 || x >= width || y < 0 || y >= height) return 0;
    return darkness[Math.floor(y) * width + Math.floor(x)];
  };

  // Bresenham's line algorithm to sum darkness
  const scoreLine = (x0, y0, x1, y1) => {
    let score = 0;
    let count = 0;
    let dx = Math.abs(x1 - x0);
    let dy = Math.abs(y1 - y0);
    let sx = x0 < x1 ? 1 : -1;
    let sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;

    let cx = x0;
    let cy = y0;

    while (true) {
      if (cx >= 0 && cx < width && cy >= 0 && cy < height) {
        score += darkness[cy * width + cx];
        count++;
      }
      if (cx === x1 && cy === y1) break;
      let e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        cx += sx;
      }
      if (e2 < dx) {
        err += dx;
        cy += sy;
      }
    }
    return count > 0 ? score / count : 0;
  };

  // Bresenham's to subtract darkness
  const eraseLine = (x0, y0, x1, y1) => {
    let dx = Math.abs(x1 - x0);
    let dy = Math.abs(y1 - y0);
    let sx = x0 < x1 ? 1 : -1;
    let sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;

    let cx = x0;
    let cy = y0;

    while (true) {
      if (cx >= 0 && cx < width && cy >= 0 && cy < height) {
        let idx = cy * width + cx;
        darkness[idx] = Math.max(0, darkness[idx] - opacityPerLine);
      }
      if (cx === x1 && cy === y1) break;
      let e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        cx += sx;
      }
      if (e2 < dx) {
        err += dx;
        cy += sy;
      }
    }
  };

  const lines = [];

  if (mode === 'xenakis') {
    let currentX = 0;
    let currentY = 0;
    let isLtr = true;
    const step = 2; // Fixed horizontal step for sweeps

    for (let yBase = 0; yBase < height; yBase += rowSpacing) {
      if (isLtr) {
        for (let xBase = 0; xBase < width; xBase += step) {
          let dark = getDarkness(xBase, yBase);
          let py = yBase;
          
          if (dark > 0) {
            if (xenakisWaveStyle === 'sine') {
              let freq = 0.05 + dark * 0.2;
              py = yBase + Math.sin(xBase * freq) * maxAmplitude * dark;
            } else {
              py = yBase + (Math.random() - 0.5) * 2 * maxAmplitude * dark;
            }
          }

          if (xBase === 0 && yBase === 0) {
            currentX = xBase;
            currentY = py;
            continue;
          }

          py = Math.max(0, Math.min(height - 1, py));
          lines.push({ x1: currentX, y1: currentY, x2: xBase, y2: py });
          currentX = xBase;
          currentY = py;
        }
      } else {
        for (let xBase = width - 1; xBase >= 0; xBase -= step) {
          let dark = getDarkness(xBase, yBase);
          let py = yBase;
          
          if (dark > 0) {
            if (xenakisWaveStyle === 'sine') {
              let freq = 0.05 + dark * 0.2;
              py = yBase + Math.sin(xBase * freq) * maxAmplitude * dark;
            } else {
              py = yBase + (Math.random() - 0.5) * 2 * maxAmplitude * dark;
            }
          }

          py = Math.max(0, Math.min(height - 1, py));
          lines.push({ x1: currentX, y1: currentY, x2: xBase, y2: py });
          currentX = xBase;
          currentY = py;
        }
      }
      isLtr = !isLtr;
    }
  } else if (mode === 'continuous') {
    // Start at a random point in the center area
    let currentX = Math.floor(width / 2);
    let currentY = Math.floor(height / 2);

    for (let i = 0; i < lineCount; i++) {
      let bestScore = -1;
      let bestX = currentX;
      let bestY = currentY;

      // Try random angles
      const numCandidates = 60;
      for (let c = 0; c < numCandidates; c++) {
        const angle = Math.random() * Math.PI * 2;
        const nx = Math.floor(currentX + Math.cos(angle) * lineLength);
        const ny = Math.floor(currentY + Math.sin(angle) * lineLength);

        // Keep inside bounds
        if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;

        const score = scoreLine(currentX, currentY, nx, ny);
        // Add a small penalty to discourage reversing direction immediately
        // but for string art it's okay.
        if (score > bestScore) {
          bestScore = score;
          bestX = nx;
          bestY = ny;
        }
      }

      if (bestScore <= 0) {
        // If we got stuck in a white area, jump to a random dark spot
        for(let attempts = 0; attempts < 100; attempts++) {
            const rx = Math.floor(Math.random() * width);
            const ry = Math.floor(Math.random() * height);
            if(getDarkness(rx, ry) > 0.1) {
                currentX = rx;
                currentY = ry;
                break;
            }
        }
        continue; // Skip drawing this line segment
      }

      lines.push({ x1: currentX, y1: currentY, x2: bestX, y2: bestY });
      eraseLine(currentX, currentY, bestX, bestY);

      currentX = bestX;
      currentY = bestY;
    }
  } else {
    // Independent mode
    const crosshatchAngles = [0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4];
    
    let clusterMap = null;
    let clusterAngles = {};

    if (lineAngleMode === 'clusters') {
      clusterMap = new Int32Array(width * height);
      let nextClusterId = 1;
      const connectThreshold = Math.max(0.05, darknessThreshold);

      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const idx = y * width + x;
          if (clusterMap[idx] === 0 && darkness[idx] > connectThreshold) {
            // BFS Flood Fill to find shape
            const queue = [idx];
            clusterMap[idx] = nextClusterId;
            
            let head = 0;
            while (head < queue.length) {
              const curr = queue[head++];
              const cx = curr % width;
              
              const neighbors = [
                curr - 1, curr + 1, curr - width, curr + width
              ];
              
              for (let i = 0; i < 4; i++) {
                const n = neighbors[i];
                if (n >= 0 && n < width * height) {
                  // prevent wrapping
                  if (Math.abs((n % width) - cx) <= 1) {
                    if (clusterMap[n] === 0 && darkness[n] > connectThreshold) {
                      clusterMap[n] = nextClusterId;
                      queue.push(n);
                    }
                  }
                }
              }
            }
            
            // Assign a random angle to this connected shape
            clusterAngles[nextClusterId] = Math.random() * Math.PI;
            nextClusterId++;
          }
        }
      }
    }
    
    for (let i = 0; i < lineCount; i++) {
      let bestScore = -1;
      let bestCx = 0;
      let bestCy = 0;
      
      // Sample a bunch of random points to find a dark area
      for (let c = 0; c < 50; c++) {
        const cx = Math.floor(Math.random() * width);
        const cy = Math.floor(Math.random() * height);
        const score = getDarkness(cx, cy);
        if (score > bestScore) {
          bestScore = score;
          bestCx = cx;
          bestCy = cy;
        }
      }

      if (bestScore <= 0.05) continue; // No dark areas left

      // Choose angle
      let angle = Math.random() * Math.PI;
      if (lineAngleMode === 'crosshatch') {
        angle = crosshatchAngles[Math.floor(Math.random() * crosshatchAngles.length)];
      } else if (lineAngleMode === 'fixed') {
        angle = (fixedAngle * Math.PI) / 180;
      } else if (lineAngleMode === 'clusters' && clusterMap) {
        const clusterId = clusterMap[bestCy * width + bestCx];
        if (clusterId > 0 && clusterAngles[clusterId] !== undefined) {
          angle = clusterAngles[clusterId];
        }
      }

      const dx = (Math.cos(angle) * lineLength) / 2;
      const dy = (Math.sin(angle) * lineLength) / 2;

      const x1 = Math.floor(bestCx - dx);
      const y1 = Math.floor(bestCy - dy);
      const x2 = Math.floor(bestCx + dx);
      const y2 = Math.floor(bestCy + dy);

      // Only draw if the line segment as a whole is reasonably dark
      const lineScore = scoreLine(x1, y1, x2, y2);
      if(lineScore > 0.05) {
        lines.push({ x1, y1, x2, y2 });
        eraseLine(x1, y1, x2, y2);
      }
    }
  }

  return lines;
}
