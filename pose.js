const clamp = number => Math.max(0, Math.min(1, number));
const mix = (a,b,t) => a+(b-a)*t;
const smooth = t => clamp(t)**2 * (3-2*clamp(t));
const ease = (time,start,end) => smooth((time-start)/(end-start));
const between = (a,b,t) => a.map((value,index) => mix(value,b[index],t));
const tau = 2*Math.PI;

// Bend a pair of equal length bones while pinning the end to the floor
// or to the type. Only the plane of the bend is stylized.
function hinge(from, to, halfLength, bend, depth) {
  const dx = to[0]-from[0], dy = to[1]-from[1];
  const span = Math.hypot(dx,dy);
  const offset = Math.sqrt(Math.max(0, halfLength**2 - .25*span**2)) * bend;
  return [(to[0]+from[0])/2 - dy * offset/span,
          (to[1]+from[1])/2 + dx * offset/span,
          (to[2]+from[2])/2 + depth];
}

function plant(hip, foot, side, facing = 0) {
  const ankle = [foot[0], foot[1], side*.115];
  const knee = hinge(hip,ankle,.271,mix(.84,-side*.1,facing),side*.069);
  const toe = [ankle[0]+mix(.063,-side*.056,facing), Math.max(.024,ankle[1]-.017),ankle[2]];
  return [knee,ankle,toe];
}

function stride(hip, distance, side, length) {
  const phase = (distance/length + (side > 0 ? .52 : .02))%1;
  const grounded = .41;
  const half = length*grounded/2;
  const travel = clamp((phase-grounded)/(1-grounded));
  let x = half - length*phase;
  if (phase > grounded) {
    // The lifted foot swings back under the hips and reaches forward.
    x = mix(-half,half,smooth(travel)) - .07*Math.sin(tau*travel);
  }
  const lift = Math.sin(Math.PI*travel);
  return [hip[0]-.085+x, .026 + .166*lift*(1.36-.72*travel)];
}

// The left stem of this A starts at (8,0) and reaches (303,660).
// The hands use the same baseline and translate with the name until release.
function pushingPose(t, distance, strideLength) {
  const tryOnce = ease(t,.26,.55)-ease(t,.56,.83);
  const brace = ease(t,.57,.95)-ease(t,.95,1.22);
  const drive = ease(t,.95,1.33);
  const stepping = ease(distance,.075,.47);
  const beat = Math.sin(tau*distance/strideLength);
  const rise = (1-Math.cos(2*tau*distance/strideLength))*.026*stepping;
  const shift = .061*tryOnce + .075*brace - .022*drive;
  const shoulder = [-.226+shift, .797-.059*tryOnce-.15*brace-.063*drive+rise,0];
  const hip = [-.32+.048*tryOnce-.069*brace-.136*drive,
               .412-.04*tryOnce-.08*brace-.044*drive+rise, 0];
  const head = [shoulder[0]+.038+.068*tryOnce+.13*brace+.107*drive,
                shoulder[1]+.436-.036*tryOnce-.067*brace-.041*drive, .02*beat];
  const arms = [], legs = [];
  for (const side of [-1,1]) {
    const height = side < 0 ? .894 : .58;
    const palm = [.012 + .447*height-.016,height+side*.009,side*.08];
    const elbow = hinge(shoulder,palm,side<0 ? .327 : .31,-.91,side*.156);
    arms.push([elbow,palm]);
    const fixed = [(side<0 ? -.136 : -.736)-distance,.026];
    const walking = stride(hip,distance,side,strideLength);
    legs.push(plant(hip,between(fixed,walking,stepping),side));
  }
  return {head, shoulder, hip, arms, legs};
}

function blendPose(a,b,t) {
  return {
    head: between(a.head,b.head,t),
    shoulder: between(a.shoulder,b.shoulder,t),
    hip: between(a.hip,b.hip,t),
    arms: a.arms.map((arm,i) => arm.map((p,j) => between(p,b.arms[i][j],t))),
    legs: a.legs.map((leg,i) => leg.map((p,j) => between(p,b.legs[i][j],t)))
  };
}

function greeting(t) {
  const skid = ease(t,2.35,2.59)-ease(t,2.59,2.95);
  const settle = ease(t,2.65,2.96)-ease(t,2.96,3.22);
  const raise = ease(t,2.8,3.10);
  const wave = ease(t,3,3.16)*(1-ease(t,3.65,3.91));
  const angle = .44+.34*Math.sin((t-3.11)*tau*2.5)*wave;
  const hip = [-.055*skid,.5-.122*skid+.019*settle,0];
  const shoulder = [-.071+.253*skid,.912-.16*skid+.018*settle,0];
  const head = [shoulder[0]-.092+.195*skid-.018*wave,
                shoulder[1]+.411-.035*skid+.01*settle, .015];
  const nearElbow = between([-.316,.728,.021],[-.425,.982,.04],raise);
  const nearHand = between([-.36,.463,.088],
      [nearElbow[0]-.335*Math.sin(angle),nearElbow[1]+.335*Math.cos(angle),.09],raise);
  const arms = [[[.212+.15*skid,.735,-.054],[.04+.4*skid,.5+.18*skid,.075]],[nearElbow,nearHand]];
  const turn = ease(t,2.6,2.99);
  const legs = [plant(hip,[.17+.14*skid,.026],-1,turn),plant(hip,[-.246-.08*skid,.026],1,turn)];
  return {head,shoulder,hip,arms,legs};
}

// Keep each elbow out to the side as its hand arcs forward and overhead.
// The elbow sits on the circle where the two equal-length bones meet.
function liftingArm(shoulder, hand, side) {
  const reach = hand.map((p,i) => p - shoulder[i]);
  const length = Math.hypot(...reach);
  const axis = reach.map(d => d / length);
  const outward = [side, -.54, -.26];
  const dot = outward.reduce((sum,d,i) => sum + d*axis[i], 0);
  const bend = outward.map((d,i) => d - dot*axis[i]);
  const radius = Math.sqrt(Math.max(0, .392**2 - (length/2)**2));
  const scale = radius / Math.hypot(...bend);
  const elbow = shoulder.map((p,i) => p + reach[i]/2 + bend[i]*scale);
  return [elbow,hand];
}

const RELEASE = 2.35;
const START = .97;
const REACH = 3.92;
const GRIP = 4.27;
const RAISED = 4.91;
const PRESENTED = 5.24;
const DANCE = 6;
const END = 8.6;

function liftSign(t) {
  const reach = ease(t,REACH,GRIP);
  const lift = ease(t,GRIP,RAISED);
  const dip = 1 - ease(t,4.31,4.80);
  const bounce = ease(t,4.68,RAISED) - ease(t,RAISED,5.18);
  const hip = [-.036*dip,.5-.142*dip+.015*bounce,0];
  const shoulder = [-.034-.029*dip,.94-.20*dip+.024*bounce,.095*dip];
  const head = [shoulder[0]-.03*dip,shoulder[1]+.325+.018*dip,.035+.15*dip];
  const legs = [plant(hip,[.17,.026],-1,1),plant(hip,[-.246,.026],1,1)];
  // Let the knees bend out and forward during the pickup, feet planted.
  legs.forEach(([knee],i) => {
    knee[0] += (i ? -.103 : .103)*dip;
    knee[2] += .13*dip;
  });
  const swing = Math.sin(Math.PI*lift);
  const tilt = -.095*swing + .105*bounce - .026*(ease(t,4.94,5.08)-ease(t,5.08,PRESENTED));
  const hands = [1,-1].map(side => {
    const grip = side * .316;
    const palm = [shoulder[0]+grip,.235+1.34*lift+.043*bounce+grip*tilt,
                  .095+.21*dip+.36*swing];
    return liftingArm(shoulder,palm,side);
  });
  const pose = {head,shoulder,hip,arms:hands,legs};
  if (t >= GRIP) return pose;

  // Swing the waving hand around the outside of the head, then take hold.
  const bend = blendPose(greeting(t),pose,reach);
  const sweep = Math.sin(Math.PI*reach);
  bend.arms[1][0][0] -= .10*sweep;
  bend.arms[1][1][0] -= .25*sweep;
  return bend;
}

// Swing the foot through depth without changing the lengths of the two bones.
function kick(hip, elevation, azimuth, bend) {
  function extend(from, angle, length) {
    const reach = length*Math.cos(angle);
    return [from[0]+reach*Math.cos(azimuth), from[1]+length*Math.sin(angle),
            from[2]+reach*Math.sin(azimuth)];
  }
  const knee = extend(hip,elevation+bend,.271);
  const ankle = extend(knee,elevation-bend,.271);
  return [knee,ankle,extend(ankle,elevation-bend-.19,.072)];
}

function breakdance(t) {
  // Transfer the board to one palm, dip, then press up into a one-arm freeze.
  const transfer = ease(t,DANCE,6.31)-ease(t,8.19,END);
  const reach = ease(t,6.13,6.54)-ease(t,7.94,8.35);
  const drop = ease(t,6.14,6.55)-ease(t,7.91,8.36);
  const lean = ease(t,6.20,6.69)-ease(t,7.74,8.27);
  const press = ease(t,6.54,6.96)-ease(t,7.55,7.94);
  const swap = ease(t,7.02,7.39);
  const rebound = ease(t,8.18,8.35)-ease(t,8.35,END);
  const shoulder = [-.034-.146*lean, .94-.48*drop+.31*press+.028*rebound,0];
  const axis = .077 + 1.22*lean + .53*press;
  const hip = [shoulder[0]+.441*Math.sin(axis),shoulder[1]-.441*Math.cos(axis),-.052*lean];
  const head = [shoulder[0]-.34*Math.sin(axis-.077),
                shoulder[1]+.325*Math.cos(axis-.077),.035+.12*lean];

  // The left hand traces an arc outside the head and stays planted for both kicks.
  const floor = [-.05,.032,.11];
  const dx = floor[0]-shoulder[0], dy = shoulder[1]-floor[1];
  const angle = mix(Math.atan2(.316,.635),Math.PI+Math.atan2(dx,dy),reach);
  const radius = mix(Math.hypot(.316,.635),Math.hypot(dx,dy),reach)+.046*Math.sin(Math.PI*reach)**2;
  const support = [shoulder[0]-radius*Math.sin(angle),Math.max(floor[1],shoulder[1]+radius*Math.cos(angle)),
                   mix(.095,floor[2],reach)];
  const grip = .316*(1-transfer);
  const center = [shoulder[0]+.128*transfer, shoulder[1]+.635+.092*transfer+.022*press,.095];
  const roll = -.09*reach+.045*press-.067*swap*press+.082*rebound;
  const slope = Math.tan(roll)/.994;
  const palm = [center[0]+grip,center[1]-grip*slope,center[2]];
  // Slide the returning hand along the slanted edge as the board levels.
  support[1] += (1-reach)*(center[1]-.635-shoulder[1]-(support[0]-center[0])*slope);
  const arms = [liftingArm(shoulder,palm,1),liftingArm(shoulder,support,-1)];

  // The front leg sweeps out first. Trade the high kick for a bent knee,
  // then let the trailing foot absorb the landing before the board is caught.
  const legs = [plant(hip,[.17,.026],-1,1),plant(hip,[-.246,.026],1,1)];
  const sweep = ease(t,6.33,6.66)-ease(t,7.69,8.10);
  const air = ease(t,6.55,6.8)-ease(t,7.70,7.94);
  const high = ease(t,6.61,6.96)-ease(t,7.54,7.88);
  const kicks = [
    kick(hip,-.68+high*(.27+1.51*swap),-.74+.57*high,.45-.4*swap*high),
    kick(hip,-.19+high*(1.35-1.91*swap),1.33-1.18*high+.35*swap,.09+.25*swap)
  ];
  legs.forEach((leg,i) => {
    legs[i] = leg.map((point,j) => between(point,kicks[i][j],i ? sweep : air));
  });

  // Wind up the board, turn it through 360 degrees on the free palm and catch.
  const spin = ease(t,6.47,7.70);
  const yaw = 378*spin - 12*ease(t,6.26,6.47) - 6*ease(t,7.70,7.98);
  return {head,shoulder,hip,arms,legs,board:{center,roll,yaw}};
}

function choreography(t, travel) {
  const firstPush = .09*ease(t,.38,.57)-.066*ease(t,.61,.88);
  const fraction = clamp((t-START)/(RELEASE-START));
  const distance = firstPush+(travel-.024)*Math.pow(fraction,1.74);
  const speed = 1.74*(travel-.024)/(RELEASE-START);
  const coast = Math.max(0,t-RELEASE);
  const strideLength = travel/Math.max(3,Math.round(travel/1.55));
  let pose;
  if (t < 2.69) {
    pose = blendPose(pushingPose(t,distance,strideLength),greeting(t),ease(t,RELEASE,2.69));
  } else if (t > DANCE && t < END) {
    pose = breakdance(t);
  } else {
    pose = t < REACH ? greeting(t) : liftSign(t);
  }
  // Swing the closer hand down past the hip during the turn.
  if (coast>0 && coast<.34) {
    const sweep = Math.sin(Math.PI*coast/.34);
    pose.arms[1][0][1] -= .16*sweep;
    pose.arms[1][1][1] -= .28*sweep;
    pose.arms[1][1][2] += .23*sweep;
    pose.legs[1][1][1] += .09*sweep;
    pose.legs[1][2][1] += .09*sweep;
  }
  return {
    pose,
    name: distance+speed*coast+Math.max(0,9-speed)*coast*ease(coast,0,.26),
    character: distance + 1.13*(1-Math.pow(1-clamp(coast/.32),2)),
    reveal: ease(t,2.39,2.94),
    // The prop starts edge-on and tips toward the reader as it clears the head.
    signPitch: 90*(1-ease(t,GRIP,RAISED))
  };
}
