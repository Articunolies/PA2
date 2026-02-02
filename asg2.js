// WebGL variables
var gl;
var canvas;
var a_Position;
var u_FragColor;
var u_ModelMatrix;
var u_GlobalRotateMatrix;
var g_cubes = {}; // Pre-allocated cube objects
var g_matrices = {}; // Pre-allocated matrix objects


// camera rotation
var g_globalRotationX = 0;
var g_globalRotationY = 0;

// animation angles
var g_headRotation = 0;
var g_earRotation = 0;
var g_legFrontRight = 0;
var g_legFrontLeft = 0;
var g_legBackRight = 0;
var g_legBackLeft = 0;

// animation toggles
var g_animateHead = false;
var g_animateEar = false;
var g_animateLegs = false;
var g_pokeAnimation = false;
var g_earEnlargement = false;
var g_earScale = 1.0;

// time
var g_startTime = performance.now()/1000.0;
var g_seconds = 0;
var g_lastFrameTime = performance.now()/1000.0;
var g_fps = 0;


// shaders
var VSHADER_SOURCE =
    'attribute vec4 a_Position;\n' +
    'uniform mat4 u_ModelMatrix;\n' +
    'uniform mat4 u_GlobalRotateMatrix;\n' +
    'void main() {\n' +
    ' gl_Position = u_GlobalRotateMatrix * u_ModelMatrix * a_Position;\n' +
    '}\n';

var FSHADER_SOURCE =
    'precision mediump float;\n' +
    'uniform vec4 u_FragColor;\n' +
    'void main() {\n' +
    '  gl_FragColor = u_FragColor;\n' +
    '}\n';

function addActionsForHtmlUI(){
   document.getElementById('globalRotationSlider_y').addEventListener('mousemove', function() { g_globalRotationY = this.value; renderScene();});
   document.getElementById('globalRotationSlider_x').addEventListener('mousemove', function() { g_globalRotationX = this.value; renderScene();});
   
   document.getElementById('headRotationSlider').addEventListener('mousemove', function() { g_headRotation = this.value; renderScene();});
   document.getElementById('earRotationSlider').addEventListener('mousemove', function() { g_earRotation = this.value; renderScene();});
   
   document.getElementById('leg_front_rightRotationSlider').addEventListener('mousemove', function() { g_legFrontRight = this.value; renderScene();});
   document.getElementById('leg_front_leftRotationSlider').addEventListener('mousemove', function() { g_legFrontLeft = this.value; renderScene();});
   document.getElementById('leg_back_rightRotationSlider').addEventListener('mousemove', function() { g_legBackRight = this.value; renderScene();});
   document.getElementById('leg_back_leftRotationSlider').addEventListener('mousemove', function() { g_legBackLeft = this.value; renderScene();});
   
   document.getElementById('toggleAnimationButton_Head').onclick = function() { g_animateHead = !g_animateHead;};
   document.getElementById('toggleAnimationButton_Ear').onclick = function() { g_animateEar = !g_animateEar;};
   document.getElementById('toggleAnimationButton_Legs').onclick = function() { g_animateLegs = !g_animateLegs;};
   
   canvas.onmousedown = function(ev) { handleMouseClick(ev); };
   canvas.onmousemove = function(ev) { handleMouseMove(ev); };
}

function setupWebGL(){
   canvas = document.getElementById('webgl');
   if (!canvas) {
       console.log('Failed to retrieve the <canvas> element');
       return;
   }

   gl = getWebGLContext(canvas);
   if(!gl){
       console.log('Failed to get the rendering context for WebGL');
       return;
   }

   gl.enable(gl.DEPTH_TEST);
}

function connectVariablesToGLSL(){
   if (!initShaders(gl, VSHADER_SOURCE, FSHADER_SOURCE)) {
       console.log('Failed to intialize shaders.');
       return;
   }

   a_Position = gl.getAttribLocation(gl.program, 'a_Position');
   if (a_Position < 0) {
       console.log('Failed to get the storage location of a_Position');
       return;
   }

   u_FragColor = gl.getUniformLocation(gl.program, 'u_FragColor');
   if (!u_FragColor) {
       console.log('Failed to get u_FragColor');
       return;
   }

   u_ModelMatrix = gl.getUniformLocation(gl.program, 'u_ModelMatrix');
   if (!u_ModelMatrix) {
       console.log('Failed to get u_ModelMatrix');
       return;
   }

   u_GlobalRotateMatrix = gl.getUniformLocation(gl.program, 'u_GlobalRotateMatrix');
   if (!u_GlobalRotateMatrix) {
       console.log('Failed to get u_GlobalRotateMatrix');
       return;
   }

   var identityM = new Matrix4();
   gl.uniformMatrix4fv(u_ModelMatrix, false, identityM.elements);

   // Pre-allocate all cube objects once instead of creating them every frame
   g_cubes = {
      body: new Cube(),
      belly: new Cube(),
      spot1: new Cube(),
      spot2: new Cube(),
      spot3: new Cube(),
      spot4: new Cube(),
      spot5: new Cube(),
      head: new Cube(),
      snout: new Cube(),
      nostrilL: new Cube(),
      nostrilR: new Cube(),
      earL: new Cube(),
      earR: new Cube(),
      hornL: new Cube(),
      hornR: new Cube(),
      eyeL: new Cube(),
      eyeR: new Cube(),
      tail: new Cube(),
      tailTip: new Cube(),
      frontleft: new Cube(),
      frontright: new Cube(),
      backleft: new Cube(),
      backright: new Cube(),
      frontleftlow: new Cube(),
      frontrightlow: new Cube(),
      backleftlow: new Cube(),
      backrightlow: new Cube()
   };

   // Pre-allocate all matrix objects to avoid creating new ones every frame
   g_matrices = {
      globalRotMat: new Matrix4(),
      headCoord: new Matrix4(),
      snoutMatrix: new Matrix4(),
      nostrilLMatrix: new Matrix4(),
      nostrilRMatrix: new Matrix4(),
      earLMatrix: new Matrix4(),
      earRMatrix: new Matrix4(),
      hornLMatrix: new Matrix4(),
      hornRMatrix: new Matrix4(),
      eyeLMatrix: new Matrix4(),
      eyeRMatrix: new Matrix4(),
      frontleftCoord: new Matrix4(),
      frontrightCoord: new Matrix4(),
      backleftCoord: new Matrix4(),
      backrightCoord: new Matrix4(),
      frontleftlowMatrix: new Matrix4(),
      frontrightlowMatrix: new Matrix4(),
      backleftlowMatrix: new Matrix4(),
      backrightlowMatrix: new Matrix4()
   };

}

function main() {
   setupWebGL();
   connectVariablesToGLSL();
   addActionsForHtmlUI();

   gl.clearColor(0.0, 0.0, 0.0, 1.0);

   requestAnimationFrame(tick);
} // end of main

function tick(){
   var currentTime = performance.now()/1000.0;
   g_seconds = currentTime - g_startTime;
   
   var deltaTime = currentTime - g_lastFrameTime;
   g_fps = 1.0 / deltaTime;
   g_lastFrameTime = currentTime;
   
   document.getElementById('fpsCounter').innerHTML = 'FPS: ' + Math.floor(g_fps);
   
   updateAnimationAngles();
   renderScene();
   requestAnimationFrame(tick);
}

function renderScene(){
   g_matrices.globalRotMat.setIdentity();
   g_matrices.globalRotMat.rotate(g_globalRotationX, 1, 0, 0);
   g_matrices.globalRotMat.rotate(g_globalRotationY, 0, 1, 0);
   gl.uniformMatrix4fv(u_GlobalRotateMatrix, false, g_matrices.globalRotMat.elements);

   gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

   drawAllShapes();
}

function updateAnimationAngles(){
   if(g_animateHead){
      g_headRotation = 20*Math.sin(g_seconds);
   }
   if(g_animateEar){
      g_earRotation = 15*Math.sin(g_seconds * 2);
   }
   if(g_animateLegs){
      g_legFrontRight = 20*Math.sin(g_seconds);
      g_legFrontLeft = 20*Math.sin(g_seconds + Math.PI);
      g_legBackRight = 20*Math.sin(g_seconds + Math.PI);
      g_legBackLeft = 20*Math.sin(g_seconds);
   }
   if(g_earEnlargement){
      g_earScale = 1.0 + 1.5*Math.sin(g_seconds * 3);
      if(g_earScale > 2.3) {
         g_earScale = 1.0;
         g_earEnlargement = false;
      }
   }
   if(g_pokeAnimation){
      var pokeTime = g_seconds % 1.0;
      if(pokeTime > 0.5) {
         g_pokeAnimation = false;
      }
   }
}

function handleMouseClick(ev) {
   if(ev.shiftKey) {
      g_earEnlargement = true;
      g_earScale = 1.0;
      g_startTime = performance.now()/1000.0;
   }
}

function handleMouseMove(ev) {
   if(ev.buttons == 1) {
      var rect = ev.target.getBoundingClientRect();
      var x = ((ev.clientX - rect.left) / canvas.width - 0.5) * 360;
      var y = ((ev.clientY - rect.top) / canvas.height - 0.5) * 360;
      g_globalRotationY = x;
      g_globalRotationX = -y;
   }
}

// Required drawCube function that takes a Matrix parameter
function drawCube(matrix) {
   var cube = new Cube();
   cube.matrix = matrix;
   cube.render();
}

function drawAllShapes(){
   // colors
   var colorHide = [0.95, 0.95, 0.95, 1.0];
   var colorEar = [0.8, 0.7, 0.6, 1.0];
   var colorMuzzle = [0.87, 0.76, 0.70, 1.0];
   var colorHoof = [0.1, 0.1, 0.1, 1.0];
   var colorSpot = [0.15, 0.15, 0.15, 1.0];
   var colorHorn = [0.92, 0.86, 0.74, 1.0];
   var colorBelly = [0.9, 0.9, 0.9, 1.0];
   var colorEye = [0.05, 0.05, 0.05, 1.0];
   var colorNostril = [0.2, 0.1, 0.1, 1.0];

   // body
   g_cubes.body.color = colorHide;
   g_cubes.body.matrix.setIdentity();
   g_cubes.body.matrix.scale(0.40, 0.25, 0.55);
   g_cubes.body.matrix.translate(-0.5, -0.1, -0.35);
   g_cubes.body.render();

   g_cubes.belly.color = colorBelly;
   g_cubes.belly.matrix.setIdentity();
   g_cubes.belly.matrix.scale(0.34, 0.16, 0.50);
   g_cubes.belly.matrix.translate(-0.5, -0.65, -0.3);
   g_cubes.belly.render();

   // spots
   g_cubes.spot1.color = colorSpot;
   g_cubes.spot1.matrix.setIdentity();
   g_cubes.spot1.matrix.scale(0.12, 0.10, 0.18);
   g_cubes.spot1.matrix.translate(-0.8, 1.5, 0.3);
   g_cubes.spot1.render();

   g_cubes.spot2.color = colorSpot;
   g_cubes.spot2.matrix.setIdentity();
   g_cubes.spot2.matrix.scale(0.14, 0.10, 0.20);
   g_cubes.spot2.matrix.translate(-1.5, 1.0, -0.8);
   g_cubes.spot2.render();

   g_cubes.spot3.color = colorSpot;
   g_cubes.spot3.matrix.setIdentity();
   g_cubes.spot3.matrix.scale(0.10, 0.08, 0.14);
   g_cubes.spot3.matrix.translate(1.2, 1.0, -0.8);
   g_cubes.spot3.render();

   g_cubes.spot4.color = colorSpot;
   g_cubes.spot4.matrix.setIdentity();
   g_cubes.spot4.matrix.scale(0.11, 0.09, 0.16);
   g_cubes.spot4.matrix.translate(1.2, 1.0, 0.8);
   g_cubes.spot4.render();

   g_cubes.spot5.color = colorSpot;
   g_cubes.spot5.matrix.setIdentity();
   g_cubes.spot5.matrix.scale(0.09, 0.07, 0.12);
   g_cubes.spot5.matrix.translate(-2.5, 1.0, 0.8);
   g_cubes.spot5.render();

   // head
   g_cubes.head.color = colorHide;
   g_cubes.head.matrix.setIdentity();
   g_cubes.head.matrix.rotate(-g_headRotation, 1, 0, 0);
   g_matrices.headCoord.set(g_cubes.head.matrix);
   g_cubes.head.matrix.scale(0.26, 0.22, 0.22);
   g_cubes.head.matrix.translate(-0.5, 0.2, -2.1);
   g_cubes.head.render();

   g_cubes.snout.color = colorMuzzle;
   g_cubes.snout.matrix.set(g_matrices.headCoord);
   g_cubes.snout.matrix.scale(0.24, 0.14, 0.18);
   g_cubes.snout.matrix.translate(-0.5, 0.2, -3.1);
   g_cubes.snout.render();

   g_cubes.nostrilL.color = colorNostril;
   g_cubes.nostrilL.matrix.set(g_matrices.headCoord);
   g_cubes.nostrilL.matrix.scale(0.04, 0.03, 0.02);
   g_cubes.nostrilL.matrix.translate(-1.8, 0.8, -30.0);
   g_cubes.nostrilL.render();

   g_cubes.nostrilR.color = colorNostril;
   g_cubes.nostrilR.matrix.set(g_matrices.headCoord);
   g_cubes.nostrilR.matrix.scale(0.04, 0.03, 0.02);
   g_cubes.nostrilR.matrix.translate(0.8, 0.8, -30.0);
   g_cubes.nostrilR.render();

   g_cubes.earL.color = colorEar;
   g_cubes.earL.matrix.set(g_matrices.headCoord);
   g_cubes.earL.matrix.rotate(-g_earRotation, 1, 0, 0);
   g_cubes.earL.matrix.scale(0.08 * g_earScale, 0.05 * g_earScale, 0.12 * g_earScale);
   g_cubes.earL.matrix.translate(-2.4, 5, -4.0);
   g_cubes.earL.render();

   g_cubes.earR.color = colorEar;
   g_cubes.earR.matrix.set(g_matrices.headCoord);
   g_cubes.earR.matrix.rotate(-g_earRotation, 1, 0, 0);
   g_cubes.earR.matrix.scale(0.08 * g_earScale, 0.05 * g_earScale, 0.12 * g_earScale);
   g_cubes.earR.matrix.translate(1.5, 5, -4.0);
   g_cubes.earR.render();

   g_cubes.hornL.color = colorHorn;
   g_cubes.hornL.matrix.set(g_matrices.headCoord);
   g_cubes.hornL.matrix.scale(0.05, 0.06, 0.10);
   g_cubes.hornL.matrix.translate(-1.9, 3.0, -6.2);
   g_cubes.hornL.render();

   g_cubes.hornR.color = colorHorn;
   g_cubes.hornR.matrix.set(g_matrices.headCoord);
   g_cubes.hornR.matrix.scale(0.05, 0.06, 0.10);
   g_cubes.hornR.matrix.translate(0.9, 3.0, -6.2);
   g_cubes.hornR.render();

   g_cubes.eyeL.color = colorEye;
   g_cubes.eyeL.matrix.set(g_matrices.headCoord);
   g_cubes.eyeL.matrix.scale(0.03, 0.03, 0.02);
   g_cubes.eyeL.matrix.translate(-1.0, 2.2, -7.8);
   g_cubes.eyeL.render();

   g_cubes.eyeR.color = colorEye;
   g_cubes.eyeR.matrix.set(g_matrices.headCoord);
   g_cubes.eyeR.matrix.scale(0.03, 0.03, 0.02);
   g_cubes.eyeR.matrix.translate(1.0, 2.2, -7.8);
   g_cubes.eyeR.render();

   // tail
   g_cubes.tail.color = colorHide;
   g_cubes.tail.matrix.setIdentity();
   g_cubes.tail.matrix.scale(0.05, 0.18, 0.05);
   g_cubes.tail.matrix.translate(-0.1, 0.5, 4.6);
   g_cubes.tail.render();

   g_cubes.tailTip.color = colorSpot;
   g_cubes.tailTip.matrix.setIdentity();
   g_cubes.tailTip.matrix.scale(0.07, 0.06, 0.07);
   g_cubes.tailTip.matrix.translate(-0.2, 0.9, 4.6);
   g_cubes.tailTip.render();

   // upper legs
   g_cubes.frontleft.color = colorHide;
   g_cubes.frontleft.matrix.setIdentity();
   g_cubes.frontleft.matrix.rotate(-g_legFrontLeft, 0, 0, 1);
   g_matrices.frontleftCoord.set(g_cubes.frontleft.matrix);
   g_cubes.frontleft.matrix.scale(0.09, -0.16, 0.09);
   g_cubes.frontleft.matrix.translate(-1.45, -0.5, -1.2);
   g_cubes.frontleft.render();

   g_cubes.frontright.color = colorHide;
   g_cubes.frontright.matrix.setIdentity();
   g_cubes.frontright.matrix.rotate(g_legFrontRight, 0, 0, 1);
   g_matrices.frontrightCoord.set(g_cubes.frontright.matrix);
   g_cubes.frontright.matrix.scale(0.09, -0.16, 0.09);
   g_cubes.frontright.matrix.translate(0.45, -0.5, -1.2);
   g_cubes.frontright.render();

   g_cubes.backleft.color = colorHide;
   g_cubes.backleft.matrix.setIdentity();
   g_cubes.backleft.matrix.rotate(-g_legBackLeft, 0, 0, 1);
   g_matrices.backleftCoord.set(g_cubes.backleft.matrix);
   g_cubes.backleft.matrix.scale(0.09, -0.16, 0.09);
   g_cubes.backleft.matrix.translate(-1.45, -0.5, 2.1);
   g_cubes.backleft.render();

   g_cubes.backright.color = colorHide;
   g_cubes.backright.matrix.setIdentity();
   g_cubes.backright.matrix.rotate(g_legBackRight, 0, 0, 1);
   g_matrices.backrightCoord.set(g_cubes.backright.matrix);
   g_cubes.backright.matrix.scale(0.09, -0.16, 0.09);
   g_cubes.backright.matrix.translate(0.45, -0.5, 2.1);
   g_cubes.backright.render();

   // lower legs
   g_cubes.frontleftlow.color = colorHoof;
   g_cubes.frontleftlow.matrix.set(g_matrices.frontleftCoord);
   g_cubes.frontleftlow.matrix.rotate(g_legFrontLeft * 0.5, 0, 0, 1);
   g_cubes.frontleftlow.matrix.scale(0.08, 0.10, 0.08);
   g_cubes.frontleftlow.matrix.translate(-1.45, -2.2, -1.1);
   g_cubes.frontleftlow.render();

   g_cubes.frontrightlow.color = colorHoof;
   g_cubes.frontrightlow.matrix.set(g_matrices.frontrightCoord);
   g_cubes.frontrightlow.matrix.rotate(g_legFrontRight * 0.5, 0, 0, 1);
   g_cubes.frontrightlow.matrix.scale(0.08, 0.10, 0.08);
   g_cubes.frontrightlow.matrix.translate(0.45, -2.2, -1.1);
   g_cubes.frontrightlow.render();

   g_cubes.backleftlow.color = colorHoof;
   g_cubes.backleftlow.matrix.set(g_matrices.backleftCoord);
   g_cubes.backleftlow.matrix.rotate(g_legBackLeft * 0.5, 0, 0, 1);
   g_cubes.backleftlow.matrix.scale(0.08, 0.10, 0.08);
   g_cubes.backleftlow.matrix.translate(-1.45, -2.2, 2.2);
   g_cubes.backleftlow.render();

   g_cubes.backrightlow.color = colorHoof;
   g_cubes.backrightlow.matrix.set(g_matrices.backrightCoord);
   g_cubes.backrightlow.matrix.rotate(g_legBackRight * 0.5, 0, 0, 1);
   g_cubes.backrightlow.matrix.scale(0.08, 0.10, 0.08);
   g_cubes.backrightlow.matrix.translate(0.45, -2.2, 2.2);
   g_cubes.backrightlow.render();
}