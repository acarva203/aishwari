// Orthographic 3D stick figure. Distances are in capital-letter heights.
// The moving pieces are round-ended rods and a pearl sphere. For each
// covered pixel, solve for the front surface and shade its actual normal.
function createFigure(canvas) {
  const context = canvas.getContext('2d');
  const cache = document.createElement('canvas');
  const ink = cache.getContext('2d');
  let unit, width, height, pixels, depth, originX, floorY;
  let night = false;

  function resize(capHeight, pixelRatio) {
    unit = Math.min(340, Math.ceil(capHeight * Math.max(2, pixelRatio * 1.25)));
    width = Math.ceil(2.3 * unit);
    height = Math.ceil(2.12 * unit);
    originX = Math.round(1.2 * unit);
    floorY = Math.round(1.8 * unit);
    cache.width = canvas.width = width;
    cache.height = canvas.height = height;
    canvas.style.width = width * capHeight / unit + 'px';
    canvas.style.height = height * capHeight / unit + 'px';
    pixels = ink.createImageData(width, height);
    depth = new Float32Array(width * height);
  }

  // Slightly elevated camera. Depth goes toward the viewer.
  function project([x,y,z], origin = originX, floor = floorY, scale = unit) {
    return [origin + x * scale, floor - (y * .994 - z * .109) * scale,
            (z * .994 + y * .109) * scale];
  }

  function rod(start, end, radius, pearl = false) {
    const [ax,ay,az] = project(start);
    const [bx,by,bz] = project(end);
    const r = radius * unit;
    const dx = bx-ax, dy = by-ay, dz = bz-az;
    const length2 = dx*dx + dy*dy;
    const halfWidth = Math.sqrt(length2 + dz*dz);
    const frontSlope = length2 > 1e-6 ? dz / Math.sqrt(length2) : 0;
    const x0 = Math.max(0, Math.floor(Math.min(ax,bx)-r-.5));
    const x1 = Math.min(width, Math.ceil(Math.max(ax,bx)+r+.5));
    const y0 = Math.max(0, Math.floor(Math.min(ay,by)-r-.5));
    const y1 = Math.min(height, Math.ceil(Math.max(ay,by)+r+.5));
    const rgba = pixels.data;
    for (let y = y0; y < y1; y++) {
      const oy = y+.5-ay;
      for (let x = x0; x < x1; x++) {
        const ox = x+.5-ax;
        const closest = length2 > 1e-6 ? (ox*dx + oy*dy) / length2 : 0;
        const edgeX = ox - clamp(closest)*dx;
        const edgeY = oy - clamp(closest)*dy;
        const coverage = clamp(r+.5-Math.sqrt(edgeX*edgeX+edgeY*edgeY));
        if (coverage === 0) continue;
        let t = 0;
        if (length2 > 1e-6) {
          const cross = ox*dy - oy*dx;
          const radial2 = r*r - cross*cross/length2;
          // The nearest point on the projected line and the closest
          // point on the actual 3D rod differ when its ends vary in z.
          t = clamp(closest + frontSlope * Math.sqrt(Math.max(0,radial2)) / halfWidth);
        } else if (dz > 0) t = 1;
        let nx = ox - t*dx, ny = oy - t*dy;
        const nz2 = r*r - nx*nx - ny*ny;
        let nz = Math.sqrt(Math.max(0,nz2));
        const z = az + t*dz + nz;
        const id = y*width + x;
        if (depth[id] >= z) continue;
        depth[id] = z;
        nx /= r;
        ny /= -r;
        nz /= r;
        // Broad key at the upper left, a cool rear strip light, and
        // ground bounce give the head a porcelain finish and the wire a sheen.
        const key = Math.max(0, -.55*nx + .72*ny + .421*nz);
        const rim = Math.max(0, .88*nx + .28*ny - .37*nz);
        const spec = Math.max(0, -.325*nx + .427*ny + .8434*nz);
        const softbox = Math.pow(spec, 12);
        const edge = 1-nz;
        const bounce = Math.max(0, -ny-.34);
        let red, green, blue;
        if (pearl) {
          const light = 133 + 87*key + 18*softbox + 24*ny + 75*rim*rim
                        + 54*bounce*bounce + 25*edge*edge + 12*nz;
          red = light - 8 + 10*key;
          green = light - 4 + 5*key;
          blue = light + 8 - 7*key;
        } else if (night) {
          const light = 124 + 83*key + 34*softbox + 82*rim*rim + 24*edge*edge;
          red = light;
          green = light+6;
          blue = light+24;
        } else {
          const light = 18 + 41*key + 46*softbox + 49*rim*rim + 17*edge*edge;
          red = light - 5;
          green = light - 2;
          blue = light + 6;
        }
        const offset = id*4;
        rgba[offset] = red;
        rgba[offset+1] = green;
        rgba[offset+2] = blue;
        rgba[offset+3] = Math.max(rgba[offset+3],255*coverage);
      }
    }
  }

  function shadow(x, y, rx, ry, opacity) {
    context.save();
    context.translate(x, y);
    context.scale(rx, ry);
    const shade = context.createRadialGradient(0,0,0,0,0,1);
    shade.addColorStop(0, 'rgba(23, 25, 48, ' + opacity + ')');
    shade.addColorStop(.5, 'rgba(23, 25, 48, ' + opacity*.45 + ')');
    shade.addColorStop(1, 'rgba(23, 25, 48, 0)');
    context.fillStyle = shade;
    context.fillRect(-1,-1,2,2);
    context.restore();
  }

  function draw(pose, location, baseline, capHeight) {
    night = document.documentElement.dataset.theme === 'dark';
    const {head,shoulder,hip,arms,legs} = pose;
    const left = location - originX / unit * capHeight;
    const top = baseline - floorY / unit * capHeight;
    canvas.style.transform = 'translate3d(' + left + 'px,' + top + 'px,0)';
    context.clearRect(0,0,width,height);
    depth.fill(-Infinity);
    pixels.data.fill(0);
    const [center] = project(hip);
    shadow(center+.058*unit, floorY, .62*unit, .064*unit, .14);
    for (const [knee,ankle,toe] of legs) {
      const [x,y] = project([ankle[0],0,ankle[2]]);
      const distance = Math.max(0,ankle[1]-.023);
      shadow(x+.028*unit, y, (.15+distance)*unit, (.027+.10*distance)*unit, .30/(1+35*distance));
      rod(hip,knee,.029);
      rod(knee,ankle,.027);
      rod(ankle,toe,.026);
    }
    rod(hip,shoulder,.033);
    rod(shoulder,head,.027);
    for (const [elbow,palm] of arms) {
      if (palm[1] < .22) {
        const [x,y] = project([palm[0],0,palm[2]]);
        shadow(x,y,.16*unit,.03*unit,.36*(1-palm[1]/.22));
      }
      rod(shoulder,elbow,.024);
      rod(elbow,palm,.023);
      rod(palm,palm,.032);
    }
    rod(head,head,.222,true);
    ink.putImageData(pixels,0,0);
    context.drawImage(cache,0,0);
  }
  return {resize,draw,project};
}
