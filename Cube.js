// Shared cube buffer (36 vertices, 6 faces)
var g_cubeVertexBuffer = null;
var g_cubeBufferReady = false;
var g_cubeVertices = new Float32Array([
   // front
   0.0,0.0,0.0, 1.0,1.0,0.0, 1.0,0.0,0.0,
   0.0,0.0,0.0, 0.0,1.0,0.0, 1.0,1.0,0.0,
   // back
   0.0,0.0,1.0, 1.0,1.0,1.0, 1.0,0.0,1.0,
   0.0,0.0,1.0, 0.0,1.0,1.0, 1.0,1.0,1.0,
   // top
   0.0,1.0,0.0, 1.0,1.0,0.0, 1.0,1.0,1.0,
   0.0,1.0,1.0, 0.0,1.0,0.0, 1.0,1.0,1.0,
   // bottom
   0.0,0.0,0.0, 0.0,0.0,1.0, 1.0,0.0,0.0,
   1.0,0.0,0.0, 1.0,0.0,1.0, 0.0,0.0,1.0,
   // left
   0.0,0.0,0.0, 0.0,1.0,0.0, 0.0,1.0,1.0,
   0.0,1.0,1.0, 0.0,0.0,0.0, 0.0,0.0,1.0,
   // right
   1.0,0.0,0.0, 1.0,1.0,0.0, 1.0,1.0,1.0,
   1.0,1.0,1.0, 1.0,0.0,0.0, 1.0,0.0,1.0
]);

function initCubeBuffer() {
   if (g_cubeBufferReady) return;
   g_cubeVertexBuffer = gl.createBuffer();
   if (!g_cubeVertexBuffer) {
      console.log('Failed to create the cube buffer');
      return;
   }
   gl.bindBuffer(gl.ARRAY_BUFFER, g_cubeVertexBuffer);
   gl.bufferData(gl.ARRAY_BUFFER, g_cubeVertices, gl.STATIC_DRAW);
   g_cubeBufferReady = true;
}

class Cube{
   constructor(){
      this.color = [1.0, 1.0, 1.0, 1.0];
      this.matrix = new Matrix4();
   }

   render() {
      var rgba = this.color;

      initCubeBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, g_cubeVertexBuffer);
      gl.vertexAttribPointer(a_Position, 3, gl.FLOAT, false, 0, 0);
      gl.enableVertexAttribArray(a_Position);

      // set model matrix
      gl.uniformMatrix4fv(u_ModelMatrix, false, this.matrix.elements);

      // front + back
      gl.uniform4f(u_FragColor, rgba[0], rgba[1], rgba[2], rgba[3]);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      gl.drawArrays(gl.TRIANGLES, 6, 6);

      // top + bottom (darker)
      gl.uniform4f(u_FragColor, rgba[0]-.20, rgba[1]-.20, rgba[2]-.20, rgba[3]);
      gl.drawArrays(gl.TRIANGLES, 12, 6);
      gl.drawArrays(gl.TRIANGLES, 18, 6);

      // left + right (slightly darker)
      gl.uniform4f(u_FragColor, rgba[0]-.10, rgba[1]-.10, rgba[2]-.10, rgba[3]);
      gl.drawArrays(gl.TRIANGLES, 24, 6);
      gl.drawArrays(gl.TRIANGLES, 30, 6);
      }
}