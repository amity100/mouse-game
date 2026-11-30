var e=Object.defineProperty,t=(t,n)=>{let r=Object.setPrototypeOf({},null);for(var i in t)e(r,i,{get:t[i],enumerable:!0});return n&1||e(r,Symbol.toStringTag,{value:`Module`}),n&2?r:Object.preventExtensions(r)};(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))n(e);new MutationObserver(e=>{for(let t of e)if(t.type===`childList`)for(let e of t.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&n(e)}).observe(document,{childList:!0,subtree:!0});function t(e){let t={};return e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t}function n(e){if(e.ep)return;e.ep=!0;let n=t(e);fetch(e.href,n)}})();var n,r,i,a,o,s,c,l,u,d=`attached`,f=1e3,p=1001,m=1002,h=1003,g=1004,_=1005,v=1006,y=1007,b=1008,x=1009,S=1010,C=1011,w=1012,T=1013,E=1014,D=1015,O=1016,k=1017,A=1018,ee=1020,te=35902,j=35899,ne=1021,M=1022,N=1023,re=1026,ie=1027,P=1028,ae=1029,F=1030,oe=1031,se=1033,I=33776,ce=33777,le=33778,ue=33779,de=35840,fe=35841,pe=35842,L=35843,me=36196,he=37492,ge=37496,R=37488,_e=37489,z=37490,ve=37491,ye=37808,be=37809,xe=37810,Se=37811,Ce=37812,B=37813,we=37814,Te=37815,Ee=37816,De=37817,Oe=37818,V=37819,ke=37820,Ae=37821,je=36492,H=36494,Me=36495,Ne=36283,Pe=36284,Fe=36285,Ie=36286,Le=2300,Re=2301,ze=2302,Be=2303,Ve=2400,He=2401,Ue=2402,We=3200,Ge=`srgb`,Ke=`srgb-linear`,qe=`linear`,Je=`srgb`,Ye=7680,Xe=35044,Ze=35048,Qe=`300 es`,$e=2e3;function et(e){for(let t=e.length-1;t>=0;--t)if(e[t]>=65535)return!0;return!1}function tt(e){return ArrayBuffer.isView(e)&&!(e instanceof DataView)}function nt(e){return document.createElementNS(`http://www.w3.org/1999/xhtml`,e)}function rt(){let e=nt(`canvas`);return e.style.display=`block`,e}var it={};function at(...e){let t=`THREE.`+e.shift();console.log(t,...e)}function ot(e){let t=e[0];if(typeof t==`string`&&t.startsWith(`TSL:`)){let t=e[1];t&&t.isStackTrace?e[0]+=` `+t.getLocation():e[1]=`Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.`}return e}function U(...e){e=ot(e);let t=`THREE.`+e.shift();{let n=e[0];n&&n.isStackTrace?console.warn(n.getError(t)):console.warn(t,...e)}}function st(...e){e=ot(e);let t=`THREE.`+e.shift();{let n=e[0];n&&n.isStackTrace?console.error(n.getError(t)):console.error(t,...e)}}function ct(...e){let t=e.join(` `);t in it||(it[t]=!0,U(...e))}function lt(e,t,n){return new Promise(function(r,i){function a(){switch(e.clientWaitSync(t,e.SYNC_FLUSH_COMMANDS_BIT,0)){case e.WAIT_FAILED:i();break;case e.TIMEOUT_EXPIRED:setTimeout(a,n);break;default:r()}}setTimeout(a,n)})}var ut={0:0,2:6,4:4,3:5,1:1,6:2,7:7,5:3},dt=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){let n=this._listeners;return n!==void 0&&n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){let n=this._listeners;if(n===void 0)return;let r=n[e];if(r!==void 0){let e=r.indexOf(t);e!==-1&&r.splice(e,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let n=t[e.type];if(n!==void 0){e.target=this;let t=n.slice(0);for(let n=0,r=t.length;n<r;n++)t[n].call(this,e);e.target=null}}},ft=`00.01.02.03.04.05.06.07.08.09.0a.0b.0c.0d.0e.0f.10.11.12.13.14.15.16.17.18.19.1a.1b.1c.1d.1e.1f.20.21.22.23.24.25.26.27.28.29.2a.2b.2c.2d.2e.2f.30.31.32.33.34.35.36.37.38.39.3a.3b.3c.3d.3e.3f.40.41.42.43.44.45.46.47.48.49.4a.4b.4c.4d.4e.4f.50.51.52.53.54.55.56.57.58.59.5a.5b.5c.5d.5e.5f.60.61.62.63.64.65.66.67.68.69.6a.6b.6c.6d.6e.6f.70.71.72.73.74.75.76.77.78.79.7a.7b.7c.7d.7e.7f.80.81.82.83.84.85.86.87.88.89.8a.8b.8c.8d.8e.8f.90.91.92.93.94.95.96.97.98.99.9a.9b.9c.9d.9e.9f.a0.a1.a2.a3.a4.a5.a6.a7.a8.a9.aa.ab.ac.ad.ae.af.b0.b1.b2.b3.b4.b5.b6.b7.b8.b9.ba.bb.bc.bd.be.bf.c0.c1.c2.c3.c4.c5.c6.c7.c8.c9.ca.cb.cc.cd.ce.cf.d0.d1.d2.d3.d4.d5.d6.d7.d8.d9.da.db.dc.dd.de.df.e0.e1.e2.e3.e4.e5.e6.e7.e8.e9.ea.eb.ec.ed.ee.ef.f0.f1.f2.f3.f4.f5.f6.f7.f8.f9.fa.fb.fc.fd.fe.ff`.split(`.`),pt=Math.PI/180,mt=180/Math.PI;function ht(){let e=Math.random()*0xffffffff|0,t=Math.random()*0xffffffff|0,n=Math.random()*0xffffffff|0,r=Math.random()*0xffffffff|0;return(ft[e&255]+ft[e>>8&255]+ft[e>>16&255]+ft[e>>24&255]+`-`+ft[t&255]+ft[t>>8&255]+`-`+ft[t>>16&15|64]+ft[t>>24&255]+`-`+ft[n&63|128]+ft[n>>8&255]+`-`+ft[n>>16&255]+ft[n>>24&255]+ft[r&255]+ft[r>>8&255]+ft[r>>16&255]+ft[r>>24&255]).toLowerCase()}function gt(e,t,n){return Math.max(t,Math.min(n,e))}function _t(e,t){return(e%t+t)%t}function vt(e,t,n){return(1-n)*e+n*t}function yt(e){return 2**Math.floor(Math.log(e)/Math.LN2)}function bt(e){switch(e.constructor){case Uint32Array:return 0xffffffff;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 0x7fffffff;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function xt(e,t){if(t.constructor===Float32Array)return e;let n=bt(t);if(n===void 0)throw Error(`THREE.MathUtils: Invalid component type.`);return Math.max(e/n,-1)}function St(e,t){if(t.constructor===Float32Array)return e;let n=bt(t);if(n===void 0)throw Error(`THREE.MathUtils: Invalid component type.`);return Math.round(e*n)}c=Symbol.iterator;var W=class{constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw Error(`THREE.Vector2: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw Error(`THREE.Vector2: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,n=this.y,r=e.elements;return this.x=r[0]*t+r[3]*n+r[6],this.y=r[1]*t+r[4]*n+r[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=gt(this.x,e.x,t.x),this.y=gt(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=gt(this.x,e,t),this.y=gt(this.y,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(gt(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(gt(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let n=Math.cos(t),r=Math.sin(t),i=this.x-e.x,a=this.y-e.y;return this.x=i*n-a*r+e.x,this.y=i*r+a*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[c](){yield this.x,yield this.y}};n=W,n.prototype.isVector2=!0;var Ct=class{constructor(e=0,t=0,n=0,r=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=r}static slerpFlat(e,t,n,r,i,a,o){let s=n[r+0],c=n[r+1],l=n[r+2],u=n[r+3],d=i[a+0],f=i[a+1],p=i[a+2],m=i[a+3];if(u!==m||s!==d||c!==f||l!==p){let e=s*d+c*f+l*p+u*m;e<0&&(d=-d,f=-f,p=-p,m=-m,e=-e);let t=1-o;if(e<.9995){let n=Math.acos(e),r=Math.sin(n);t=Math.sin(t*n)/r,o=Math.sin(o*n)/r,s=s*t+d*o,c=c*t+f*o,l=l*t+p*o,u=u*t+m*o}else{s=s*t+d*o,c=c*t+f*o,l=l*t+p*o,u=u*t+m*o;let e=1/Math.sqrt(s*s+c*c+l*l+u*u);s*=e,c*=e,l*=e,u*=e}}e[t]=s,e[t+1]=c,e[t+2]=l,e[t+3]=u}static multiplyQuaternionsFlat(e,t,n,r,i,a){let o=n[r],s=n[r+1],c=n[r+2],l=n[r+3],u=i[a],d=i[a+1],f=i[a+2],p=i[a+3];return e[t]=o*p+l*u+s*f-c*d,e[t+1]=s*p+l*d+c*u-o*f,e[t+2]=c*p+l*f+o*d-s*u,e[t+3]=l*p-o*u-s*d-c*f,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,r){return this._x=e,this._y=t,this._z=n,this._w=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let n=e._x,r=e._y,i=e._z,a=e._order,o=Math.cos,s=Math.sin,c=o(n/2),l=o(r/2),u=o(i/2),d=s(n/2),f=s(r/2),p=s(i/2);switch(a){case`XYZ`:this._x=d*l*u+c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u-d*f*p;break;case`YXZ`:this._x=d*l*u+c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u+d*f*p;break;case`ZXY`:this._x=d*l*u-c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u-d*f*p;break;case`ZYX`:this._x=d*l*u-c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u+d*f*p;break;case`YZX`:this._x=d*l*u+c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u-d*f*p;break;case`XZY`:this._x=d*l*u-c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u+d*f*p;break;default:U(`Quaternion: .setFromEuler() encountered an unknown order: `+a)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let n=t/2,r=Math.sin(n);return this._x=e.x*r,this._y=e.y*r,this._z=e.z*r,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,n=t[0],r=t[4],i=t[8],a=t[1],o=t[5],s=t[9],c=t[2],l=t[6],u=t[10],d=n+o+u;if(d>0){let e=.5/Math.sqrt(d+1);this._w=.25/e,this._x=(l-s)*e,this._y=(i-c)*e,this._z=(a-r)*e}else if(n>o&&n>u){let e=2*Math.sqrt(1+n-o-u);this._w=(l-s)/e,this._x=.25*e,this._y=(r+a)/e,this._z=(i+c)/e}else if(o>u){let e=2*Math.sqrt(1+o-n-u);this._w=(i-c)/e,this._x=(r+a)/e,this._y=.25*e,this._z=(s+l)/e}else{let e=2*Math.sqrt(1+u-n-o);this._w=(a-r)/e,this._x=(i+c)/e,this._y=(s+l)/e,this._z=.25*e}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<1e-8?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(gt(this.dot(e),-1,1)))}rotateTowards(e,t){let n=this.angleTo(e);if(n===0)return this;let r=Math.min(1,t/n);return this.slerp(e,r),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x*=e,this._y*=e,this._z*=e,this._w*=e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let n=e._x,r=e._y,i=e._z,a=e._w,o=t._x,s=t._y,c=t._z,l=t._w;return this._x=n*l+a*o+r*c-i*s,this._y=r*l+a*s+i*o-n*c,this._z=i*l+a*c+n*s-r*o,this._w=a*l-n*o-r*s-i*c,this._onChangeCallback(),this}slerp(e,t){let n=e._x,r=e._y,i=e._z,a=e._w,o=this.dot(e);o<0&&(n=-n,r=-r,i=-i,a=-a,o=-o);let s=1-t;if(o<.9995){let e=Math.acos(o),c=Math.sin(e);s=Math.sin(s*e)/c,t=Math.sin(t*e)/c,this._x=this._x*s+n*t,this._y=this._y*s+r*t,this._z=this._z*s+i*t,this._w=this._w*s+a*t,this._onChangeCallback()}else this._x=this._x*s+n*t,this._y=this._y*s+r*t,this._z=this._z*s+i*t,this._w=this._w*s+a*t,this.normalize();return this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),r=Math.sqrt(1-n),i=Math.sqrt(n);return this.set(r*Math.sin(e),r*Math.cos(e),i*Math.sin(t),i*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}};l=Symbol.iterator;var G=class{constructor(e=0,t=0,n=0){this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw Error(`THREE.Vector3: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw Error(`THREE.Vector3: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(Tt.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(Tt.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,n=this.y,r=this.z,i=e.elements;return this.x=i[0]*t+i[3]*n+i[6]*r,this.y=i[1]*t+i[4]*n+i[7]*r,this.z=i[2]*t+i[5]*n+i[8]*r,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,n=this.y,r=this.z,i=e.elements,a=1/(i[3]*t+i[7]*n+i[11]*r+i[15]);return this.x=(i[0]*t+i[4]*n+i[8]*r+i[12])*a,this.y=(i[1]*t+i[5]*n+i[9]*r+i[13])*a,this.z=(i[2]*t+i[6]*n+i[10]*r+i[14])*a,this}applyQuaternion(e){let t=this.x,n=this.y,r=this.z,i=e.x,a=e.y,o=e.z,s=e.w,c=2*(a*r-o*n),l=2*(o*t-i*r),u=2*(i*n-a*t);return this.x=t+s*c+a*u-o*l,this.y=n+s*l+o*c-i*u,this.z=r+s*u+i*l-a*c,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,n=this.y,r=this.z,i=e.elements;return this.x=i[0]*t+i[4]*n+i[8]*r,this.y=i[1]*t+i[5]*n+i[9]*r,this.z=i[2]*t+i[6]*n+i[10]*r,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=gt(this.x,e.x,t.x),this.y=gt(this.y,e.y,t.y),this.z=gt(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=gt(this.x,e,t),this.y=gt(this.y,e,t),this.z=gt(this.z,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(gt(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let n=e.x,r=e.y,i=e.z,a=t.x,o=t.y,s=t.z;return this.x=r*s-i*o,this.y=i*a-n*s,this.z=n*o-r*a,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return wt.copy(this).projectOnVector(e),this.sub(wt)}reflect(e){return this.sub(wt.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(gt(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y,r=this.z-e.z;return t*t+n*n+r*r}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){let r=Math.sin(t)*e;return this.x=r*Math.sin(n),this.y=Math.cos(t)*e,this.z=r*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),r=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=r,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[l](){yield this.x,yield this.y,yield this.z}};r=G,r.prototype.isVector3=!0;var wt=new G,Tt=new Ct,Et=class{constructor(e,t,n,r,i,a,o,s,c){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,r,i,a,o,s,c)}set(e,t,n,r,i,a,o,s,c){let l=this.elements;return l[0]=e,l[1]=r,l[2]=o,l[3]=t,l[4]=i,l[5]=s,l[6]=n,l[7]=a,l[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,r=t.elements,i=this.elements,a=n[0],o=n[3],s=n[6],c=n[1],l=n[4],u=n[7],d=n[2],f=n[5],p=n[8],m=r[0],h=r[3],g=r[6],_=r[1],v=r[4],y=r[7],b=r[2],x=r[5],S=r[8];return i[0]=a*m+o*_+s*b,i[3]=a*h+o*v+s*x,i[6]=a*g+o*y+s*S,i[1]=c*m+l*_+u*b,i[4]=c*h+l*v+u*x,i[7]=c*g+l*y+u*S,i[2]=d*m+f*_+p*b,i[5]=d*h+f*v+p*x,i[8]=d*g+f*y+p*S,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8];return t*a*l-t*o*c-n*i*l+n*o*s+r*i*c-r*a*s}invert(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8],u=l*a-o*c,d=o*s-l*i,f=c*i-a*s,p=t*u+n*d+r*f;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);let m=1/p;return e[0]=u*m,e[1]=(r*c-l*n)*m,e[2]=(o*n-r*a)*m,e[3]=d*m,e[4]=(l*t-r*s)*m,e[5]=(r*i-o*t)*m,e[6]=f*m,e[7]=(n*s-c*t)*m,e[8]=(a*t-n*i)*m,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,r,i,a,o){let s=Math.cos(i),c=Math.sin(i);return this.set(n*s,n*c,-n*(s*a+c*o)+a+e,-r*c,r*s,-r*(-c*a+s*o)+o+t,0,0,1),this}scale(e,t){return ct(`Matrix3: .scale() is deprecated. Use .makeScale() instead.`),this.premultiply(Dt.makeScale(e,t)),this}rotate(e){return ct(`Matrix3: .rotate() is deprecated. Use .makeRotation() instead.`),this.premultiply(Dt.makeRotation(-e)),this}translate(e,t){return ct(`Matrix3: .translate() is deprecated. Use .makeTranslation() instead.`),this.premultiply(Dt.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,n=e.elements;for(let e=0;e<9;e++)if(t[e]!==n[e])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}};i=Et,i.prototype.isMatrix3=!0;var Dt=new Et,Ot=new Et().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),kt=new Et().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function At(){let e={enabled:!0,workingColorSpace:Ke,spaces:{},convert:function(e,t,n){return this.enabled===!1||t===n||!t||!n||(this.spaces[t].transfer===`srgb`&&(e.r=Mt(e.r),e.g=Mt(e.g),e.b=Mt(e.b)),this.spaces[t].primaries!==this.spaces[n].primaries&&(e.applyMatrix3(this.spaces[t].toXYZ),e.applyMatrix3(this.spaces[n].fromXYZ)),this.spaces[n].transfer===`srgb`&&(e.r=Nt(e.r),e.g=Nt(e.g),e.b=Nt(e.b))),e},workingToColorSpace:function(e,t){return this.convert(e,this.workingColorSpace,t)},colorSpaceToWorking:function(e,t){return this.convert(e,t,this.workingColorSpace)},getPrimaries:function(e){return this.spaces[e].primaries},getTransfer:function(e){return e===``?qe:this.spaces[e].transfer},getToneMappingMode:function(e){return this.spaces[e].outputColorSpaceConfig.toneMappingMode||`standard`},getLuminanceCoefficients:function(e,t=this.workingColorSpace){return e.fromArray(this.spaces[t].luminanceCoefficients)},define:function(e){Object.assign(this.spaces,e)},_getMatrix:function(e,t,n){return e.copy(this.spaces[n].fromXYZ).multiply(this.spaces[t].toXYZ)},_getDrawingBufferColorSpace:function(e){return this.spaces[e].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(e=this.workingColorSpace){return this.spaces[e].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],n=[.2126,.7152,.0722],r=[.3127,.329];return e.define({[Ke]:{primaries:t,whitePoint:r,transfer:qe,toXYZ:Ot,fromXYZ:kt,luminanceCoefficients:n,workingColorSpaceConfig:{unpackColorSpace:Ge},outputColorSpaceConfig:{drawingBufferColorSpace:Ge}},[Ge]:{primaries:t,whitePoint:r,transfer:Je,toXYZ:Ot,fromXYZ:kt,luminanceCoefficients:n,outputColorSpaceConfig:{drawingBufferColorSpace:Ge}}}),e}var jt=At();function Mt(e){return e<.04045?e*.0773993808:(e*.9478672986+.0521327014)**2.4}function Nt(e){return e<.0031308?e*12.92:1.055*e**.41666-.055}var Pt,Ft=class{static getDataURL(e,t=`image/png`){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>`u`)return e.src;let n;if(e instanceof HTMLCanvasElement)n=e;else{Pt===void 0&&(Pt=nt(`canvas`)),Pt.width=e.width,Pt.height=e.height;let t=Pt.getContext(`2d`);e instanceof ImageData?t.putImageData(e,0,0):t.drawImage(e,0,0,e.width,e.height),n=Pt}return n.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap){let t=nt(`canvas`);t.width=e.width,t.height=e.height;let n=t.getContext(`2d`);n.drawImage(e,0,0,e.width,e.height);let r=n.getImageData(0,0,e.width,e.height),i=r.data;for(let e=0;e<i.length;e++)i[e]=Mt(i[e]/255)*255;return n.putImageData(r,0,0),t}if(e.data){let t=e.data.slice(0);for(let e=0;e<t.length;e++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[e]=Math.floor(Mt(t[e]/255)*255):t[e]=Mt(t[e]);return{data:t,width:e.width,height:e.height}}return U(`ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied.`),e}},It=0,Lt=class{constructor(e=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:It++}),this.uuid=ht(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){let t=this.data;return typeof HTMLVideoElement<`u`&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<`u`&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t===null?e.set(0,0,0):e.set(t.width||0,t.height||0,t.depth||0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e==`string`;if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let n={uuid:this.uuid,url:``},r=this.data;if(r!==null){let e;if(Array.isArray(r)){e=[];for(let t=0,n=r.length;t<n;t++)r[t].isDataTexture?e.push(Rt(r[t].image)):e.push(Rt(r[t]))}else e=Rt(r);n.url=e}return t||(e.images[this.uuid]=n),n}};function Rt(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap?Ft.getDataURL(e):e.data?{data:Array.from(e.data),width:e.width,height:e.height,type:e.data.constructor.name}:(U(`Texture: Unable to serialize Texture.`),{})}var zt=0,Bt=new G,Vt=class e extends dt{constructor(t=e.DEFAULT_IMAGE,n=e.DEFAULT_MAPPING,r=p,i=p,a=v,o=b,s=N,c=x,l=e.DEFAULT_ANISOTROPY,u=``){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:zt++}),this.uuid=ht(),this.name=``,this.source=new Lt(t),this.mipmaps=[],this.mapping=n,this.channel=0,this.wrapS=r,this.wrapT=i,this.magFilter=a,this.minFilter=o,this.anisotropy=l,this.format=s,this.internalFormat=null,this.type=c,this.offset=new W(0,0),this.repeat=new W(1,1),this.center=new W(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Et,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=u,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(Bt).x}get height(){return this.source.getSize(Bt).y}get depth(){return this.source.getSize(Bt).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.mipmapsAutoUpdate=e.mipmapsAutoUpdate,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isPMREMTexture=e.isPMREMTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(let t in e){let n=e[t];if(n===void 0){U(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}let r=this[t];r===void 0?U(`Texture.setValues(): property '${t}' does not exist.`):r&&n&&r.isVector2&&n.isVector2||r&&n&&r.isVector3&&n.isVector3||r&&n&&r.isMatrix3&&n.isMatrix3?r.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e==`string`;if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let n={metadata:{version:4.7,type:`Texture`,generator:`Texture.toJSON`},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:`dispose`})}transformUv(e){if(this.mapping!==300)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case f:e.x-=Math.floor(e.x);break;case p:e.x=e.x<0?0:1;break;case m:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x-=Math.floor(e.x)}if(e.y<0||e.y>1)switch(this.wrapT){case f:e.y-=Math.floor(e.y);break;case p:e.y=e.y<0?0:1;break;case m:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y-=Math.floor(e.y)}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};Vt.DEFAULT_IMAGE=null,Vt.DEFAULT_MAPPING=300,Vt.DEFAULT_ANISOTROPY=1,u=Symbol.iterator;var Ht=class{constructor(e=0,t=0,n=0,r=1){this.x=e,this.y=t,this.z=n,this.w=r}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,r){return this.x=e,this.y=t,this.z=n,this.w=r,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw Error(`THREE.Vector4: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw Error(`THREE.Vector4: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w===void 0?1:e.w,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,n=this.y,r=this.z,i=this.w,a=e.elements;return this.x=a[0]*t+a[4]*n+a[8]*r+a[12]*i,this.y=a[1]*t+a[5]*n+a[9]*r+a[13]*i,this.z=a[2]*t+a[6]*n+a[10]*r+a[14]*i,this.w=a[3]*t+a[7]*n+a[11]*r+a[15]*i,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);let t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,n,r,i,a=.01,o=.1,s=e.elements,c=s[0],l=s[4],u=s[8],d=s[1],f=s[5],p=s[9],m=s[2],h=s[6],g=s[10];if(Math.abs(l-d)<a&&Math.abs(u-m)<a&&Math.abs(p-h)<a){if(Math.abs(l+d)<o&&Math.abs(u+m)<o&&Math.abs(p+h)<o&&Math.abs(c+f+g-3)<o)return this.set(1,0,0,0),this;t=Math.PI;let e=(c+1)/2,s=(f+1)/2,_=(g+1)/2,v=(l+d)/4,y=(u+m)/4,b=(p+h)/4;return e>s&&e>_?e<a?(n=0,r=.707106781,i=.707106781):(n=Math.sqrt(e),r=v/n,i=y/n):s>_?s<a?(n=.707106781,r=0,i=.707106781):(r=Math.sqrt(s),n=v/r,i=b/r):_<a?(n=.707106781,r=.707106781,i=0):(i=Math.sqrt(_),n=y/i,r=b/i),this.set(n,r,i,t),this}let _=Math.sqrt((h-p)*(h-p)+(u-m)*(u-m)+(d-l)*(d-l));return Math.abs(_)<.001&&(_=1),this.x=(h-p)/_,this.y=(u-m)/_,this.z=(d-l)/_,this.w=Math.acos((c+f+g-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=gt(this.x,e.x,t.x),this.y=gt(this.y,e.y,t.y),this.z=gt(this.z,e.z,t.z),this.w=gt(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=gt(this.x,e,t),this.y=gt(this.y,e,t),this.z=gt(this.z,e,t),this.w=gt(this.w,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(gt(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[u](){yield this.x,yield this.y,yield this.z,yield this.w}};a=Ht,a.prototype.isVector4=!0;var Ut=class extends dt{constructor(e=1,t=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:v,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},n),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=n.depth,this.scissor=new Ht(0,0,e,t),this.scissorTest=!1,this.viewport=new Ht(0,0,e,t),this.textures=[];let r=n.count;for(let i=0;i<r;i++)this.textures[i]=new Vt({width:e,height:t,depth:n.depth}),this.textures[i].isRenderTargetTexture=!0,this.textures[i].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveColorBuffer=n.resolveColorBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.storeMultisampledColorBuffer=n.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=n.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=n.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview,this.useArrayDepthTexture=n.useArrayDepthTexture}_setTextureOptions(e={}){let t={minFilter:v,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(t.mapping=e.mapping),e.wrapS!==void 0&&(t.wrapS=e.wrapS),e.wrapT!==void 0&&(t.wrapT=e.wrapT),e.wrapR!==void 0&&(t.wrapR=e.wrapR),e.magFilter!==void 0&&(t.magFilter=e.magFilter),e.minFilter!==void 0&&(t.minFilter=e.minFilter),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.anisotropy!==void 0&&(t.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),e.mipmapsAutoUpdate!==void 0&&(t.mipmapsAutoUpdate=e.mipmapsAutoUpdate),e.internalFormat!==void 0&&(t.internalFormat=e.internalFormat);for(let e=0;e<this.textures.length;e++)this.textures[e].setValues(t)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),e!==null&&e.renderTarget===null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,n=1){if(this.width!==e||this.height!==t||this.depth!==n){this.width=e,this.height=t,this.depth=n;for(let r=0,i=this.textures.length;r<i;r++)this.textures[r].image.width=e,this.textures[r].image.height=t,this.textures[r].image.depth=n,this.textures[r].isData3DTexture!==!0&&(this.textures[r].isArrayTexture=this.textures[r].image.depth>1);this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,n=e.textures.length;t<n;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;let n=Object.assign({},e.textures[t].image);this.textures[t].source=new Lt(n)}if(this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveColorBuffer=e.resolveColorBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,this.storeMultisampledColorBuffer=e.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=e.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=e.storeMultisampledStencilBuffer,e.depthTexture!==null){if(e.depthTexture.renderTarget===e){let t=e.depthTexture.clone();t.renderTarget=null,this.depthTexture=t}else this.depthTexture=e.depthTexture}else this.depthTexture=null;return this.samples=e.samples,this.multiview=e.multiview,this.useArrayDepthTexture=e.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:`dispose`})}},Wt=class extends Ut{constructor(e=1,t=1,n={}){super(e,t,n),this.isWebGLRenderTarget=!0}},Gt=class extends Vt{constructor(e=null,t=1,n=1,r=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:n,depth:r},this.magFilter=h,this.minFilter=h,this.wrapR=p,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}},Kt=class extends Vt{constructor(e=null,t=1,n=1,r=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:n,depth:r},this.magFilter=h,this.minFilter=h,this.wrapR=p,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}},qt=class e{constructor(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h)}set(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h){let g=this.elements;return g[0]=e,g[4]=t,g[8]=n,g[12]=r,g[1]=i,g[5]=a,g[9]=o,g[13]=s,g[2]=c,g[6]=l,g[10]=u,g[14]=d,g[3]=f,g[7]=p,g[11]=m,g[15]=h,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new e().fromArray(this.elements)}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){let t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),n.set(0,0,1),this):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();let t=this.elements,n=e.elements,r=1/Jt.setFromMatrixColumn(e,0).length(),i=1/Jt.setFromMatrixColumn(e,1).length(),a=1/Jt.setFromMatrixColumn(e,2).length();return t[0]=n[0]*r,t[1]=n[1]*r,t[2]=n[2]*r,t[3]=0,t[4]=n[4]*i,t[5]=n[5]*i,t[6]=n[6]*i,t[7]=0,t[8]=n[8]*a,t[9]=n[9]*a,t[10]=n[10]*a,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,n=e.x,r=e.y,i=e.z,a=Math.cos(n),o=Math.sin(n),s=Math.cos(r),c=Math.sin(r),l=Math.cos(i),u=Math.sin(i);if(e.order===`XYZ`){let e=a*l,n=a*u,r=o*l,i=o*u;t[0]=s*l,t[4]=-s*u,t[8]=c,t[1]=n+r*c,t[5]=e-i*c,t[9]=-o*s,t[2]=i-e*c,t[6]=r+n*c,t[10]=a*s}else if(e.order===`YXZ`){let e=s*l,n=s*u,r=c*l,i=c*u;t[0]=e+i*o,t[4]=r*o-n,t[8]=a*c,t[1]=a*u,t[5]=a*l,t[9]=-o,t[2]=n*o-r,t[6]=i+e*o,t[10]=a*s}else if(e.order===`ZXY`){let e=s*l,n=s*u,r=c*l,i=c*u;t[0]=e-i*o,t[4]=-a*u,t[8]=r+n*o,t[1]=n+r*o,t[5]=a*l,t[9]=i-e*o,t[2]=-a*c,t[6]=o,t[10]=a*s}else if(e.order===`ZYX`){let e=a*l,n=a*u,r=o*l,i=o*u;t[0]=s*l,t[4]=r*c-n,t[8]=e*c+i,t[1]=s*u,t[5]=i*c+e,t[9]=n*c-r,t[2]=-c,t[6]=o*s,t[10]=a*s}else if(e.order===`YZX`){let e=a*s,n=a*c,r=o*s,i=o*c;t[0]=s*l,t[4]=i-e*u,t[8]=r*u+n,t[1]=u,t[5]=a*l,t[9]=-o*l,t[2]=-c*l,t[6]=n*u+r,t[10]=e-i*u}else if(e.order===`XZY`){let e=a*s,n=a*c,r=o*s,i=o*c;t[0]=s*l,t[4]=-u,t[8]=c*l,t[1]=e*u+i,t[5]=a*l,t[9]=n*u-r,t[2]=r*u-n,t[6]=o*l,t[10]=i*u+e}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(Xt,e,Zt)}lookAt(e,t,n){let r=this.elements;return en.subVectors(e,t),en.lengthSq()===0&&(en.z=1),en.normalize(),Qt.crossVectors(n,en),Qt.lengthSq()===0&&(Math.abs(n.z)===1?en.x+=1e-4:en.z+=1e-4,en.normalize(),Qt.crossVectors(n,en)),Qt.normalize(),$t.crossVectors(en,Qt),r[0]=Qt.x,r[4]=$t.x,r[8]=en.x,r[1]=Qt.y,r[5]=$t.y,r[9]=en.y,r[2]=Qt.z,r[6]=$t.z,r[10]=en.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,r=t.elements,i=this.elements,a=n[0],o=n[4],s=n[8],c=n[12],l=n[1],u=n[5],d=n[9],f=n[13],p=n[2],m=n[6],h=n[10],g=n[14],_=n[3],v=n[7],y=n[11],b=n[15],x=r[0],S=r[4],C=r[8],w=r[12],T=r[1],E=r[5],D=r[9],O=r[13],k=r[2],A=r[6],ee=r[10],te=r[14],j=r[3],ne=r[7],M=r[11],N=r[15];return i[0]=a*x+o*T+s*k+c*j,i[4]=a*S+o*E+s*A+c*ne,i[8]=a*C+o*D+s*ee+c*M,i[12]=a*w+o*O+s*te+c*N,i[1]=l*x+u*T+d*k+f*j,i[5]=l*S+u*E+d*A+f*ne,i[9]=l*C+u*D+d*ee+f*M,i[13]=l*w+u*O+d*te+f*N,i[2]=p*x+m*T+h*k+g*j,i[6]=p*S+m*E+h*A+g*ne,i[10]=p*C+m*D+h*ee+g*M,i[14]=p*w+m*O+h*te+g*N,i[3]=_*x+v*T+y*k+b*j,i[7]=_*S+v*E+y*A+b*ne,i[11]=_*C+v*D+y*ee+b*M,i[15]=_*w+v*O+y*te+b*N,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[4],r=e[8],i=e[12],a=e[1],o=e[5],s=e[9],c=e[13],l=e[2],u=e[6],d=e[10],f=e[14],p=e[3],m=e[7],h=e[11],g=e[15],_=s*f-c*d,v=o*f-c*u,y=o*d-s*u,b=a*f-c*l,x=a*d-s*l,S=a*u-o*l;return t*(m*_-h*v+g*y)-n*(p*_-h*b+g*x)+r*(p*v-m*b+g*S)-i*(p*y-m*x+h*S)}determinantAffine(){let e=this.elements,t=e[0],n=e[4],r=e[8],i=e[1],a=e[5],o=e[9],s=e[2],c=e[6],l=e[10];return t*(a*l-o*c)-n*(i*l-o*s)+r*(i*c-a*s)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){let r=this.elements;return e.isVector3?(r[12]=e.x,r[13]=e.y,r[14]=e.z):(r[12]=e,r[13]=t,r[14]=n),this}invert(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8],u=e[9],d=e[10],f=e[11],p=e[12],m=e[13],h=e[14],g=e[15],_=t*o-n*a,v=t*s-r*a,y=t*c-i*a,b=n*s-r*o,x=n*c-i*o,S=r*c-i*s,C=l*m-u*p,w=l*h-d*p,T=l*g-f*p,E=u*h-d*m,D=u*g-f*m,O=d*g-f*h,k=_*O-v*D+y*E+b*T-x*w+S*C;if(k===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let A=1/k;return e[0]=(o*O-s*D+c*E)*A,e[1]=(r*D-n*O-i*E)*A,e[2]=(m*S-h*x+g*b)*A,e[3]=(d*x-u*S-f*b)*A,e[4]=(s*T-a*O-c*w)*A,e[5]=(t*O-r*T+i*w)*A,e[6]=(h*y-p*S-g*v)*A,e[7]=(l*S-d*y+f*v)*A,e[8]=(a*D-o*T+c*C)*A,e[9]=(n*T-t*D-i*C)*A,e[10]=(p*x-m*y+g*_)*A,e[11]=(u*y-l*x-f*_)*A,e[12]=(o*w-a*E-s*C)*A,e[13]=(t*E-n*w+r*C)*A,e[14]=(m*v-p*b-h*_)*A,e[15]=(l*b-u*v+d*_)*A,this}scale(e){let t=this.elements,n=e.x,r=e.y,i=e.z;return t[0]*=n,t[4]*=r,t[8]*=i,t[1]*=n,t[5]*=r,t[9]*=i,t[2]*=n,t[6]*=r,t[10]*=i,t[3]*=n,t[7]*=r,t[11]*=i,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],r=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,r))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let n=Math.cos(t),r=Math.sin(t),i=1-n,a=e.x,o=e.y,s=e.z,c=i*a,l=i*o;return this.set(c*a+n,c*o-r*s,c*s+r*o,0,c*o+r*s,l*o+n,l*s-r*a,0,c*s-r*o,l*s+r*a,i*s*s+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,r,i,a){return this.set(1,n,i,0,e,1,a,0,t,r,1,0,0,0,0,1),this}compose(e,t,n){let r=this.elements,i=t._x,a=t._y,o=t._z,s=t._w,c=i+i,l=a+a,u=o+o,d=i*c,f=i*l,p=i*u,m=a*l,h=a*u,g=o*u,_=s*c,v=s*l,y=s*u,b=n.x,x=n.y,S=n.z;return r[0]=(1-(m+g))*b,r[1]=(f+y)*b,r[2]=(p-v)*b,r[3]=0,r[4]=(f-y)*x,r[5]=(1-(d+g))*x,r[6]=(h+_)*x,r[7]=0,r[8]=(p+v)*S,r[9]=(h-_)*S,r[10]=(1-(d+m))*S,r[11]=0,r[12]=e.x,r[13]=e.y,r[14]=e.z,r[15]=1,this}decompose(e,t,n){let r=this.elements;e.x=r[12],e.y=r[13],e.z=r[14];let i=this.determinantAffine();if(i===0)return n.set(1,1,1),t.identity(),this;let a=Jt.set(r[0],r[1],r[2]).length(),o=Jt.set(r[4],r[5],r[6]).length(),s=Jt.set(r[8],r[9],r[10]).length();i<0&&(a=-a),Yt.copy(this);let c=1/a,l=1/o,u=1/s;return Yt.elements[0]*=c,Yt.elements[1]*=c,Yt.elements[2]*=c,Yt.elements[4]*=l,Yt.elements[5]*=l,Yt.elements[6]*=l,Yt.elements[8]*=u,Yt.elements[9]*=u,Yt.elements[10]*=u,t.setFromRotationMatrix(Yt),n.x=a,n.y=o,n.z=s,this}makePerspective(e,t,n,r,i,a,o=$e,s=!1){let c=this.elements,l=2*i/(t-e),u=2*i/(n-r),d=(t+e)/(t-e),f=(n+r)/(n-r),p,m;if(s)p=i/(a-i),m=a*i/(a-i);else if(o===2e3)p=-(a+i)/(a-i),m=-2*a*i/(a-i);else if(o===2001)p=-a/(a-i),m=-a*i/(a-i);else throw Error(`THREE.Matrix4.makePerspective(): Invalid coordinate system: `+o);return c[0]=l,c[4]=0,c[8]=d,c[12]=0,c[1]=0,c[5]=u,c[9]=f,c[13]=0,c[2]=0,c[6]=0,c[10]=p,c[14]=m,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(e,t,n,r,i,a,o=$e,s=!1){let c=this.elements,l=2/(t-e),u=2/(n-r),d=-(t+e)/(t-e),f=-(n+r)/(n-r),p,m;if(s)p=1/(a-i),m=a/(a-i);else if(o===2e3)p=-2/(a-i),m=-(a+i)/(a-i);else if(o===2001)p=-1/(a-i),m=-i/(a-i);else throw Error(`THREE.Matrix4.makeOrthographic(): Invalid coordinate system: `+o);return c[0]=l,c[4]=0,c[8]=0,c[12]=d,c[1]=0,c[5]=u,c[9]=0,c[13]=f,c[2]=0,c[6]=0,c[10]=p,c[14]=m,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(e){let t=this.elements,n=e.elements;for(let e=0;e<16;e++)if(t[e]!==n[e])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}};o=qt,o.prototype.isMatrix4=!0;var Jt=new G,Yt=new qt,Xt=new G(0,0,0),Zt=new G(1,1,1),Qt=new G,$t=new G,en=new G,tn=new qt,nn=new Ct,rn=class e{constructor(t=0,n=0,r=0,i=e.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=n,this._z=r,this._order=i}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,r=this._order){return this._x=e,this._y=t,this._z=n,this._order=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){let r=e.elements,i=r[0],a=r[4],o=r[8],s=r[1],c=r[5],l=r[9],u=r[2],d=r[6],f=r[10];switch(t){case`XYZ`:this._y=Math.asin(gt(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-l,f),this._z=Math.atan2(-a,i)):(this._x=Math.atan2(d,c),this._z=0);break;case`YXZ`:this._x=Math.asin(-gt(l,-1,1)),Math.abs(l)<.9999999?(this._y=Math.atan2(o,f),this._z=Math.atan2(s,c)):(this._y=Math.atan2(-u,i),this._z=0);break;case`ZXY`:this._x=Math.asin(gt(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-u,f),this._z=Math.atan2(-a,c)):(this._y=0,this._z=Math.atan2(s,i));break;case`ZYX`:this._y=Math.asin(-gt(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(d,f),this._z=Math.atan2(s,i)):(this._x=0,this._z=Math.atan2(-a,c));break;case`YZX`:this._z=Math.asin(gt(s,-1,1)),Math.abs(s)<.9999999?(this._x=Math.atan2(-l,c),this._y=Math.atan2(-u,i)):(this._x=0,this._y=Math.atan2(o,f));break;case`XZY`:this._z=Math.asin(-gt(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(d,c),this._y=Math.atan2(o,i)):(this._x=Math.atan2(-l,f),this._y=0);break;default:U(`Euler: .setFromRotationMatrix() encountered an unknown order: `+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return tn.makeRotationFromQuaternion(e),this.setFromRotationMatrix(tn,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return nn.setFromEuler(this),this.setFromQuaternion(nn,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};rn.DEFAULT_ORDER=`XYZ`;var an=class{constructor(){this.mask=1}set(e){this.mask=1<<e>>>0}enable(e){this.mask|=1<<e}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e}disable(e){this.mask&=~(1<<e)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return!!(this.mask&1<<e)}},on=0,sn=new G,cn=new Ct,ln=new qt,un=new G,dn=new G,fn=new G,pn=new Ct,mn=new G(1,0,0),hn=new G(0,1,0),gn=new G(0,0,1),_n={type:`added`},vn={type:`removed`},yn={type:`childadded`,child:null},bn={type:`childremoved`,child:null},xn=class e extends dt{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:on++}),this.uuid=ht(),this.name=``,this.type=`Object3D`,this.parent=null,this.children=[],this.up=e.DEFAULT_UP.clone();let t=new G,n=new rn,r=new Ct,i=new G(1,1,1);function a(){r.setFromEuler(n,!1)}function o(){n.setFromQuaternion(r,void 0,!1)}n._onChange(a),r._onChange(o),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:n},quaternion:{configurable:!0,enumerable:!0,value:r},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new qt},normalMatrix:{value:new Et}}),this.matrix=new qt,this.matrixWorld=new qt,this.matrixAutoUpdate=e.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=e.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new an,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return cn.setFromAxisAngle(e,t),this.quaternion.multiply(cn),this}rotateOnWorldAxis(e,t){return cn.setFromAxisAngle(e,t),this.quaternion.premultiply(cn),this}rotateX(e){return this.rotateOnAxis(mn,e)}rotateY(e){return this.rotateOnAxis(hn,e)}rotateZ(e){return this.rotateOnAxis(gn,e)}translateOnAxis(e,t){return sn.copy(e).applyQuaternion(this.quaternion),this.position.add(sn.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(mn,e)}translateY(e){return this.translateOnAxis(hn,e)}translateZ(e){return this.translateOnAxis(gn,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(ln.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?un.copy(e):un.set(e,t,n);let r=this.parent;this.updateWorldMatrix(!0,!1),dn.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?ln.lookAt(dn,un,this.up):ln.lookAt(un,dn,this.up),this.quaternion.setFromRotationMatrix(ln),r&&(ln.extractRotation(r.matrixWorld),cn.setFromRotationMatrix(ln),this.quaternion.premultiply(cn.invert()))}add(e){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return e===this?(st(`Object3D.add: object can't be added as a child of itself.`,e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(_n),yn.child=e,this.dispatchEvent(yn),yn.child=null):st(`Object3D.add: object not an instance of THREE.Object3D.`,e),this)}remove(e){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.remove(arguments[e]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(vn),bn.child=e,this.dispatchEvent(bn),bn.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),ln.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),ln.multiply(e.parent.matrixWorld)),e.applyMatrix4(ln),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(_n),yn.child=e,this.dispatchEvent(yn),yn.child=null,this}getObjectById(e){return this.getObjectByProperty(`id`,e)}getObjectByName(e){return this.getObjectByProperty(`name`,e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,r=this.children.length;n<r;n++){let r=this.children[n].getObjectByProperty(e,t);if(r!==void 0)return r}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);let r=this.children;for(let i=0,a=r.length;i<a;i++)r[i].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(dn,e,fn),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(dn,pn,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(e){e(this);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let e=this.pivot;if(e!==null){let t=e.x,n=e.y,r=e.z,i=this.matrix.elements;i[12]+=t-i[0]*t-i[4]*n-i[8]*r,i[13]+=n-i[1]*t-i[5]*n-i[9]*r,i[14]+=r-i[2]*t-i[6]*n-i[10]*r}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t,n=!1){let r=this.parent;if(e===!0&&r!==null&&r.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),t===!0){let e=this.children;for(let t=0,r=e.length;t<r;t++)e[t].updateWorldMatrix(!1,!0,n)}}toJSON(e){let t=e===void 0||typeof e==`string`,n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:`Object`,generator:`Object3D.toJSON`});let r={};r.uuid=this.uuid,r.type=this.type,r.name=this.name,r.castShadow=this.castShadow,r.receiveShadow=this.receiveShadow,r.visible=this.visible,r.frustumCulled=this.frustumCulled,r.renderOrder=this.renderOrder,r.static=this.static,r.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(r.userData=this.userData),r.layers=this.layers.mask,r.matrix=this.matrix.toArray(),r.up=this.up.toArray(),this.pivot!==null&&(r.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(r.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(r.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(r.type=`InstancedMesh`,r.count=this.count,r.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(r.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(r.type=`BatchedMesh`,r.perObjectFrustumCulled=this.perObjectFrustumCulled,r.sortObjects=this.sortObjects,r.drawRanges=this._drawRanges,r.reservedRanges=this._reservedRanges,r.geometryInfo=this._geometryInfo.map(e=>({...e,boundingBox:e.boundingBox?e.boundingBox.toJSON():void 0,boundingSphere:e.boundingSphere?e.boundingSphere.toJSON():void 0})),r.instanceInfo=this._instanceInfo.map(e=>({...e})),r.availableInstanceIds=this._availableInstanceIds.slice(),r.availableGeometryIds=this._availableGeometryIds.slice(),r.nextIndexStart=this._nextIndexStart,r.nextVertexStart=this._nextVertexStart,r.geometryCount=this._geometryCount,r.maxInstanceCount=this._maxInstanceCount,r.maxVertexCount=this._maxVertexCount,r.maxIndexCount=this._maxIndexCount,r.geometryInitialized=this._geometryInitialized,r.matricesTexture=this._matricesTexture.toJSON(e),r.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(r.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(r.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(r.boundingBox=this.boundingBox.toJSON()));function i(t,n){return t[n.uuid]===void 0&&(t[n.uuid]=n.toJSON(e)),n.uuid}if(this.isScene)this.background&&(this.background.isColor?r.background=this.background.toJSON():this.background.isTexture&&(r.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(r.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){r.geometry=i(e.geometries,this.geometry);let t=this.geometry.parameters;if(t!==void 0&&t.shapes!==void 0){let n=t.shapes;if(Array.isArray(n))for(let t=0,r=n.length;t<r;t++){let r=n[t];i(e.shapes,r)}else i(e.shapes,n)}}if(this.isSkinnedMesh&&(r.bindMode=this.bindMode,r.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(i(e.skeletons,this.skeleton),r.skeleton=this.skeleton.uuid)),this.material!==void 0){if(Array.isArray(this.material)){let t=[];for(let n=0,r=this.material.length;n<r;n++)t.push(i(e.materials,this.material[n]));r.material=t}else r.material=i(e.materials,this.material)}if(this.children.length>0){r.children=[];for(let t=0;t<this.children.length;t++)r.children.push(this.children[t].toJSON(e).object)}if(this.animations.length>0){r.animations=[];for(let t=0;t<this.animations.length;t++){let n=this.animations[t];r.animations.push(i(e.animations,n))}}if(t){let t=a(e.geometries),r=a(e.materials),i=a(e.textures),o=a(e.images),s=a(e.shapes),c=a(e.skeletons),l=a(e.animations),u=a(e.nodes);t.length>0&&(n.geometries=t),r.length>0&&(n.materials=r),i.length>0&&(n.textures=i),o.length>0&&(n.images=o),s.length>0&&(n.shapes=s),c.length>0&&(n.skeletons=c),l.length>0&&(n.animations=l),u.length>0&&(n.nodes=u)}return n.object=r,n;function a(e){let t=[];for(let n in e){let r=e[n];delete r.metadata,t.push(r)}return t}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot===null?null:e.pivot.clone(),this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let t=0;t<e.children.length;t++){let n=e.children[t];this.add(n.clone())}return this}dispose(){this.dispatchEvent({type:`dispose`})}};xn.DEFAULT_UP=new G(0,1,0),xn.DEFAULT_MATRIX_AUTO_UPDATE=!0,xn.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var Sn=class extends xn{constructor(){super(),this.isGroup=!0,this.type=`Group`}},Cn={type:`move`},wn=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new Sn,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new Sn,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new G,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new G),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new Sn,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new G,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new G,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){let t=this._hand;if(t)for(let n of e.hand.values())this._getHandJoint(t,n)}return this.dispatchEvent({type:`connected`,data:e}),this}disconnect(e){return this.dispatchEvent({type:`disconnected`,data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,n){let r=null,i=null,a=null,o=this._targetRay,s=this._grip,c=this._hand;if(e&&t.session.visibilityState!==`visible-blurred`){if(c&&e.hand){a=!0;for(let r of e.hand.values()){let e=t.getJointPose(r,n),i=this._getHandJoint(c,r);e!==null&&(i.matrix.fromArray(e.transform.matrix),i.matrix.decompose(i.position,i.quaternion,i.scale),i.matrixWorldNeedsUpdate=!0,i.jointRadius=e.radius),i.visible=e!==null}let r=c.joints[`index-finger-tip`],i=c.joints[`thumb-tip`],o=r.position.distanceTo(i.position);c.inputState.pinching&&o>.025?(c.inputState.pinching=!1,this.dispatchEvent({type:`pinchend`,handedness:e.handedness,target:this})):!c.inputState.pinching&&o<=.015&&(c.inputState.pinching=!0,this.dispatchEvent({type:`pinchstart`,handedness:e.handedness,target:this}))}else s!==null&&e.gripSpace&&(i=t.getPose(e.gripSpace,n),i!==null&&(s.matrix.fromArray(i.transform.matrix),s.matrix.decompose(s.position,s.quaternion,s.scale),s.matrixWorldNeedsUpdate=!0,i.linearVelocity?(s.hasLinearVelocity=!0,s.linearVelocity.copy(i.linearVelocity)):s.hasLinearVelocity=!1,i.angularVelocity?(s.hasAngularVelocity=!0,s.angularVelocity.copy(i.angularVelocity)):s.hasAngularVelocity=!1,s.eventsEnabled&&s.dispatchEvent({type:`gripUpdated`,data:e,target:this})));o!==null&&(r=t.getPose(e.targetRaySpace,n),r===null&&i!==null&&(r=i),r!==null&&(o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.matrixWorldNeedsUpdate=!0,r.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(r.linearVelocity)):o.hasLinearVelocity=!1,r.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(r.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(Cn)))}return o!==null&&(o.visible=r!==null),s!==null&&(s.visible=i!==null),c!==null&&(c.visible=a!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){let n=new Sn;n.matrixAutoUpdate=!1,n.visible=!1,e.joints[t.jointName]=n,e.add(n)}return e.joints[t.jointName]}},Tn={aliceblue:0xf0f8ff,antiquewhite:0xfaebd7,aqua:65535,aquamarine:8388564,azure:0xf0ffff,beige:0xf5f5dc,bisque:0xffe4c4,black:0,blanchedalmond:0xffebcd,blue:255,blueviolet:9055202,brown:0xa52a2a,burlywood:0xdeb887,cadetblue:6266528,chartreuse:8388352,chocolate:0xd2691e,coral:0xff7f50,cornflowerblue:6591981,cornsilk:0xfff8dc,crimson:0xdc143c,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:0xb8860b,darkgray:0xa9a9a9,darkgreen:25600,darkgrey:0xa9a9a9,darkkhaki:0xbdb76b,darkmagenta:9109643,darkolivegreen:5597999,darkorange:0xff8c00,darkorchid:0x9932cc,darkred:9109504,darksalmon:0xe9967a,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:0xff1493,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:0xb22222,floralwhite:0xfffaf0,forestgreen:2263842,fuchsia:0xff00ff,gainsboro:0xdcdcdc,ghostwhite:0xf8f8ff,gold:0xffd700,goldenrod:0xdaa520,gray:8421504,green:32768,greenyellow:0xadff2f,grey:8421504,honeydew:0xf0fff0,hotpink:0xff69b4,indianred:0xcd5c5c,indigo:4915330,ivory:0xfffff0,khaki:0xf0e68c,lavender:0xe6e6fa,lavenderblush:0xfff0f5,lawngreen:8190976,lemonchiffon:0xfffacd,lightblue:0xadd8e6,lightcoral:0xf08080,lightcyan:0xe0ffff,lightgoldenrodyellow:0xfafad2,lightgray:0xd3d3d3,lightgreen:9498256,lightgrey:0xd3d3d3,lightpink:0xffb6c1,lightsalmon:0xffa07a,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:0xb0c4de,lightyellow:0xffffe0,lime:65280,limegreen:3329330,linen:0xfaf0e6,magenta:0xff00ff,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:0xba55d3,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:0xc71585,midnightblue:1644912,mintcream:0xf5fffa,mistyrose:0xffe4e1,moccasin:0xffe4b5,navajowhite:0xffdead,navy:128,oldlace:0xfdf5e6,olive:8421376,olivedrab:7048739,orange:0xffa500,orangered:0xff4500,orchid:0xda70d6,palegoldenrod:0xeee8aa,palegreen:0x98fb98,paleturquoise:0xafeeee,palevioletred:0xdb7093,papayawhip:0xffefd5,peachpuff:0xffdab9,peru:0xcd853f,pink:0xffc0cb,plum:0xdda0dd,powderblue:0xb0e0e6,purple:8388736,rebeccapurple:6697881,red:0xff0000,rosybrown:0xbc8f8f,royalblue:4286945,saddlebrown:9127187,salmon:0xfa8072,sandybrown:0xf4a460,seagreen:3050327,seashell:0xfff5ee,sienna:0xa0522d,silver:0xc0c0c0,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:0xfffafa,springgreen:65407,steelblue:4620980,tan:0xd2b48c,teal:32896,thistle:0xd8bfd8,tomato:0xff6347,turquoise:4251856,violet:0xee82ee,wheat:0xf5deb3,white:0xffffff,whitesmoke:0xf5f5f5,yellow:0xffff00,yellowgreen:0x9acd32},En={h:0,s:0,l:0},Dn={h:0,s:0,l:0};function On(e,t,n){return n<0&&(n+=1),n>1&&--n,n<1/6?e+(t-e)*6*n:n<.5?t:n<2/3?e+(t-e)*6*(2/3-n):e}var K=class{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){if(t===void 0&&n===void 0){let t=e;t&&t.isColor?this.copy(t):typeof t==`number`?this.setHex(t):typeof t==`string`&&this.setStyle(t)}else this.setRGB(e,t,n);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=Ge){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,jt.colorSpaceToWorking(this,t),this}setRGB(e,t,n,r=jt.workingColorSpace){return this.r=e,this.g=t,this.b=n,jt.colorSpaceToWorking(this,r),this}setHSL(e,t,n,r=jt.workingColorSpace){if(e=_t(e,1),t=gt(t,0,1),n=gt(n,0,1),t===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+t):n+t-n*t,i=2*n-r;this.r=On(i,r,e+1/3),this.g=On(i,r,e),this.b=On(i,r,e-1/3)}return jt.colorSpaceToWorking(this,r),this}setStyle(e,t=Ge){function n(t){t!==void 0&&parseFloat(t)<1&&U(`Color: Alpha component of `+e+` will be ignored.`)}let r;if(r=/^(\w+)\(([^\)]*)\)/.exec(e)){let i,a=r[1],o=r[2];switch(a){case`rgb`:case`rgba`:if(i=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setRGB(Math.min(255,parseInt(i[1],10))/255,Math.min(255,parseInt(i[2],10))/255,Math.min(255,parseInt(i[3],10))/255,t);if(i=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setRGB(Math.min(100,parseFloat(i[1]))/100,Math.min(100,parseFloat(i[2]))/100,Math.min(100,parseFloat(i[3]))/100,t);break;case`hsl`:case`hsla`:if(i=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setHSL(parseFloat(i[1])/360,parseFloat(i[2])/100,parseFloat(i[3])/100,t);break;default:U(`Color: Unknown color model `+e)}}else if(r=/^\#([A-Fa-f\d]+)$/.exec(e)){let n=r[1],i=n.length;if(i===3)return this.setRGB(parseInt(n.charAt(0),16)/15,parseInt(n.charAt(1),16)/15,parseInt(n.charAt(2),16)/15,t);if(i===6)return this.setHex(parseInt(n,16),t);U(`Color: Invalid hex color `+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=Ge){let n=Tn[e.toLowerCase()];return n===void 0?U(`Color: Unknown color `+e):this.setHex(n,t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=Mt(e.r),this.g=Mt(e.g),this.b=Mt(e.b),this}copyLinearToSRGB(e){return this.r=Nt(e.r),this.g=Nt(e.g),this.b=Nt(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=Ge){return jt.workingToColorSpace(kn.copy(this),e),Math.round(gt(kn.r*255,0,255))*65536+Math.round(gt(kn.g*255,0,255))*256+Math.round(gt(kn.b*255,0,255))}getHexString(e=Ge){return(`000000`+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=jt.workingColorSpace){jt.workingToColorSpace(kn.copy(this),t);let n=kn.r,r=kn.g,i=kn.b,a=Math.max(n,r,i),o=Math.min(n,r,i),s,c,l=(o+a)/2;if(o===a)s=0,c=0;else{let e=a-o;switch(c=l<=.5?e/(a+o):e/(2-a-o),a){case n:s=(r-i)/e+(r<i?6:0);break;case r:s=(i-n)/e+2;break;case i:s=(n-r)/e+4}s/=6}return e.h=s,e.s=c,e.l=l,e}getRGB(e,t=jt.workingColorSpace){return jt.workingToColorSpace(kn.copy(this),t),e.r=kn.r,e.g=kn.g,e.b=kn.b,e}getStyle(e=Ge){jt.workingToColorSpace(kn.copy(this),e);let t=kn.r,n=kn.g,r=kn.b;return e===`srgb`?`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(r*255)})`:`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${r.toFixed(3)})`}offsetHSL(e,t,n){return this.getHSL(En),this.setHSL(En.h+e,En.s+t,En.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(En),e.getHSL(Dn);let n=vt(En.h,Dn.h,t),r=vt(En.s,Dn.s,t),i=vt(En.l,Dn.l,t);return this.setHSL(n,r,i),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,n=this.g,r=this.b,i=e.elements;return this.r=i[0]*t+i[3]*n+i[6]*r,this.g=i[1]*t+i[4]*n+i[7]*r,this.b=i[2]*t+i[5]*n+i[8]*r,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},kn=new K;K.NAMES=Tn;var An=class e{constructor(e,t=25e-5){this.isFogExp2=!0,this.name=``,this.color=new K(e),this.density=t}clone(){return new e(this.color,this.density)}toJSON(){return{type:`FogExp2`,name:this.name,color:this.color.getHex(),density:this.density}}},jn=class extends xn{constructor(){super(),this.isScene=!0,this.type=`Scene`,this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new rn,this.environmentIntensity=1,this.environmentRotation=new rn,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}copy(e,t){return super.copy(e,t),this.background=e.background===null?null:e.background.clone(),this.environment=e.environment===null?null:e.environment.clone(),this.fog=e.fog===null?null:e.fog.clone(),this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),this.overrideMaterial=e.overrideMaterial===null?null:e.overrideMaterial.clone(),this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){let t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),t.object.backgroundBlurriness=this.backgroundBlurriness,t.object.backgroundIntensity=this.backgroundIntensity,t.object.backgroundRotation=this.backgroundRotation.toArray(),t.object.environmentIntensity=this.environmentIntensity,t.object.environmentRotation=this.environmentRotation.toArray(),t}},Mn=new G,Nn=new G,Pn=new G,Fn=new G,In=new G,Ln=new G,Rn=new G,zn=new G,Bn=new G,Vn=new G,Hn=new Ht,Un=new Ht,Wn=new Ht,Gn=class e{constructor(e=new G,t=new G,n=new G){this.a=e,this.b=t,this.c=n}static getNormal(e,t,n,r){r.subVectors(n,t),Mn.subVectors(e,t),r.cross(Mn);let i=r.lengthSq();return i>0?r.multiplyScalar(1/Math.sqrt(i)):r.set(0,0,0)}static getBarycoord(e,t,n,r,i){Mn.subVectors(r,t),Nn.subVectors(n,t),Pn.subVectors(e,t);let a=Mn.dot(Mn),o=Mn.dot(Nn),s=Mn.dot(Pn),c=Nn.dot(Nn),l=Nn.dot(Pn),u=a*c-o*o;if(u===0)return i.set(0,0,0),null;let d=1/u,f=(c*s-o*l)*d,p=(a*l-o*s)*d;return i.set(1-f-p,p,f)}static containsPoint(e,t,n,r){return this.getBarycoord(e,t,n,r,Fn)!==null&&Fn.x>=0&&Fn.y>=0&&Fn.x+Fn.y<=1}static getInterpolation(e,t,n,r,i,a,o,s){return this.getBarycoord(e,t,n,r,Fn)===null?(s.x=0,s.y=0,`z`in s&&(s.z=0),`w`in s&&(s.w=0),null):(s.setScalar(0),s.addScaledVector(i,Fn.x),s.addScaledVector(a,Fn.y),s.addScaledVector(o,Fn.z),s)}static getInterpolatedAttribute(e,t,n,r,i,a){return Hn.setScalar(0),Un.setScalar(0),Wn.setScalar(0),Hn.fromBufferAttribute(e,t),Un.fromBufferAttribute(e,n),Wn.fromBufferAttribute(e,r),a.setScalar(0),a.addScaledVector(Hn,i.x),a.addScaledVector(Un,i.y),a.addScaledVector(Wn,i.z),a}static isFrontFacing(e,t,n,r){return Mn.subVectors(n,t),Nn.subVectors(e,t),Mn.cross(Nn).dot(r)<0}set(e,t,n){return this.a.copy(e),this.b.copy(t),this.c.copy(n),this}setFromPointsAndIndices(e,t,n,r){return this.a.copy(e[t]),this.b.copy(e[n]),this.c.copy(e[r]),this}setFromAttributeAndIndices(e,t,n,r){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,n),this.c.fromBufferAttribute(e,r),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return Mn.subVectors(this.c,this.b),Nn.subVectors(this.a,this.b),Mn.cross(Nn).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return e.getNormal(this.a,this.b,this.c,t)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,n){return e.getBarycoord(t,this.a,this.b,this.c,n)}getInterpolation(t,n,r,i,a){return e.getInterpolation(t,this.a,this.b,this.c,n,r,i,a)}containsPoint(t){return e.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return e.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){let n=this.a,r=this.b,i=this.c,a,o;In.subVectors(r,n),Ln.subVectors(i,n),zn.subVectors(e,n);let s=In.dot(zn),c=Ln.dot(zn);if(s<=0&&c<=0)return t.copy(n);Bn.subVectors(e,r);let l=In.dot(Bn),u=Ln.dot(Bn);if(l>=0&&u<=l)return t.copy(r);let d=s*u-l*c;if(d<=0&&s>=0&&l<=0&&s-l>0)return a=s/(s-l),t.copy(n).addScaledVector(In,a);Vn.subVectors(e,i);let f=In.dot(Vn),p=Ln.dot(Vn);if(p>=0&&f<=p)return t.copy(i);let m=f*c-s*p;if(m<=0&&c>=0&&p<=0)return o=c/(c-p),t.copy(n).addScaledVector(Ln,o);let h=l*p-f*u;if(h<=0&&u-l>=0&&f-p>=0)return Rn.subVectors(i,r),o=(u-l)/(u-l+(f-p)),t.copy(r).addScaledVector(Rn,o);let g=1/(h+m+d);return a=m*g,o=d*g,t.copy(n).addScaledVector(In,a).addScaledVector(Ln,o)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}},Kn=class{constructor(e=new G(1/0,1/0,1/0),t=new G(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t+=3)this.expandByPoint(Jn.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,n=e.count;t<n;t++)this.expandByPoint(Jn.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){let n=Jn.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(n),this.max.copy(e).add(n),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);let n=e.geometry;if(n!==void 0){let r=n.getAttribute(`position`);if(t===!0&&r!==void 0&&e.isInstancedMesh!==!0&&e.isBatchedMesh!==!0)for(let t=0,n=r.count;t<n;t++)e.isMesh===!0?e.getVertexPosition(t,Jn):Jn.fromBufferAttribute(r,t),Jn.applyMatrix4(e.matrixWorld),this.expandByPoint(Jn);else e.boundingBox===void 0?(n.boundingBox===null&&n.computeBoundingBox(),Yn.copy(n.boundingBox)):(e.boundingBox===null&&e.computeBoundingBox(),Yn.copy(e.boundingBox)),Yn.applyMatrix4(e.matrixWorld),this.union(Yn)}let r=e.children;for(let e=0,n=r.length;e<n;e++)this.expandByObject(r[e],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return this.clampPoint(e.center,Jn),Jn.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let t,n;return e.normal.x>0?(t=e.normal.x*this.min.x,n=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,n=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,n+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,n+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,n+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,n+=e.normal.z*this.min.z),t<=-e.constant&&n>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter(nr),rr.subVectors(this.max,nr),Xn.subVectors(e.a,nr),Zn.subVectors(e.b,nr),Qn.subVectors(e.c,nr),$n.subVectors(Zn,Xn),er.subVectors(Qn,Zn),tr.subVectors(Xn,Qn);let t=[0,-$n.z,$n.y,0,-er.z,er.y,0,-tr.z,tr.y,$n.z,0,-$n.x,er.z,0,-er.x,tr.z,0,-tr.x,-$n.y,$n.x,0,-er.y,er.x,0,-tr.y,tr.x,0];return!or(t,Xn,Zn,Qn,rr)||(t=[1,0,0,0,1,0,0,0,1],!or(t,Xn,Zn,Qn,rr))?!1:(ir.crossVectors($n,er),t=[ir.x,ir.y,ir.z],or(t,Xn,Zn,Qn,rr))}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,Jn).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(Jn).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()||(qn[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),qn[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),qn[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),qn[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),qn[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),qn[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),qn[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),qn[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(qn)),this}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}},qn=[new G,new G,new G,new G,new G,new G,new G,new G],Jn=new G,Yn=new Kn,Xn=new G,Zn=new G,Qn=new G,$n=new G,er=new G,tr=new G,nr=new G,rr=new G,ir=new G,ar=new G;function or(e,t,n,r,i){for(let a=0,o=e.length-3;a<=o;a+=3){ar.fromArray(e,a);let o=i.x*Math.abs(ar.x)+i.y*Math.abs(ar.y)+i.z*Math.abs(ar.z),s=t.dot(ar),c=n.dot(ar),l=r.dot(ar);if(Math.max(-Math.max(s,c,l),Math.min(s,c,l))>o)return!1}return!0}var sr=new G,cr=new W,lr=0,ur=class extends dt{constructor(e,t,n=!1){if(super(),Array.isArray(e))throw TypeError(`THREE.BufferAttribute: array should be a Typed Array.`);this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:lr++}),this.name=``,this.array=e,this.itemSize=t,this.count=e===void 0?0:e.length/t,this.normalized=n,this.usage=Xe,this.updateRanges=[],this.gpuType=D,this.version=0,this._normalizationScale=e===void 0?void 0:bt(e)}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this._normalizationScale=e._normalizationScale,this}copyAt(e,t,n){e*=this.itemSize,n*=t.itemSize;for(let r=0,i=this.itemSize;r<i;r++)this.array[e+r]=t.array[n+r];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,n=this.count;t<n;t++)cr.fromBufferAttribute(this,t),cr.applyMatrix3(e),this.setXY(t,cr.x,cr.y);else if(this.itemSize===3)for(let t=0,n=this.count;t<n;t++)sr.fromBufferAttribute(this,t),sr.applyMatrix3(e),this.setXYZ(t,sr.x,sr.y,sr.z);return this}applyMatrix4(e){for(let t=0,n=this.count;t<n;t++)sr.fromBufferAttribute(this,t),sr.applyMatrix4(e),this.setXYZ(t,sr.x,sr.y,sr.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)sr.fromBufferAttribute(this,t),sr.applyNormalMatrix(e),this.setXYZ(t,sr.x,sr.y,sr.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)sr.fromBufferAttribute(this,t),sr.transformDirection(e),this.setXYZ(t,sr.x,sr.y,sr.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let n=this.array[e*this.itemSize+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.array[e*this.itemSize+t]=n,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=this._denormalize(t)),t}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=this._denormalize(t)),t}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=this._denormalize(t)),t}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=this._denormalize(t)),t}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.array[e+0]=t,this.array[e+1]=n,this}setXYZ(e,t,n,r){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=r,this}setXYZW(e,t,n,r,i){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r),i=this._normalize(i)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=r,this.array[e+3]=i,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return e.name=this.name,e.usage=this.usage,e.gpuType=this.gpuType,e}dispose(){this.dispatchEvent({type:`dispose`})}_denormalize(e){let t=this._normalizationScale;return t===void 0?xt(e,this.array):Math.max(e/t,-1)}_normalize(e){let t=this._normalizationScale;return t===void 0?St(e,this.array):Math.round(e*t)}},dr=class extends ur{constructor(e,t,n){super(new Uint16Array(e),t,n)}},fr=class extends ur{constructor(e,t,n){super(new Uint32Array(e),t,n)}},pr=class extends ur{constructor(e,t,n){super(new Float32Array(e),t,n)}},mr=new Kn,hr=new G,gr=new G,_r=class{constructor(e=new G,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){let n=this.center;t===void 0?mr.setFromPoints(e).getCenter(n):n.copy(t);let r=0;for(let t=0,i=e.length;t<i;t++)r=Math.max(r,n.distanceToSquared(e[t]));return this.radius=Math.sqrt(r),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){let t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){let n=this.center.distanceToSquared(e);return t.copy(e),n>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius*=e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;hr.subVectors(e,this.center);let t=hr.lengthSq();if(t>this.radius*this.radius){let e=Math.sqrt(t),n=(e-this.radius)*.5;this.center.addScaledVector(hr,n/e),this.radius+=n}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(gr.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(hr.copy(e.center).add(gr)),this.expandByPoint(hr.copy(e.center).sub(gr))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}},vr=0,yr=new qt,br=new xn,xr=new G,Sr=new Kn,Cr=new Kn,wr=new G,Tr=class e extends dt{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:vr++}),this.uuid=ht(),this.name=``,this.type=`BufferGeometry`,this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(e){return this.index=Array.isArray(e)?new(et(e)?fr:dr)(e,1):e,this}setIndirect(e,t=0){return this.indirect=e,this.indirectOffset=t,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,n=0){this.groups.push({start:e,count:t,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){let t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let t=new Et().getNormalMatrix(e);n.applyNormalMatrix(t),n.needsUpdate=!0}let r=this.attributes.tangent;return r!==void 0&&(r.transformDirection(e),r.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(e){return yr.makeRotationFromQuaternion(e),this.applyMatrix4(yr),this}rotateX(e){return yr.makeRotationX(e),this.applyMatrix4(yr),this}rotateY(e){return yr.makeRotationY(e),this.applyMatrix4(yr),this}rotateZ(e){return yr.makeRotationZ(e),this.applyMatrix4(yr),this}translate(e,t,n){return yr.makeTranslation(e,t,n),this.applyMatrix4(yr),this}scale(e,t,n){return yr.makeScale(e,t,n),this.applyMatrix4(yr),this}lookAt(e){return br.lookAt(e),br.updateMatrix(),this.applyMatrix4(br.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(xr).negate(),this.translate(xr.x,xr.y,xr.z),this}setFromPoints(e){let t=this.getAttribute(`position`);if(t===void 0){let t=[];for(let n=0,r=e.length;n<r;n++){let r=e[n];t.push(r.x,r.y,r.z||0)}this.setAttribute(`position`,new pr(t,3))}else{let n=Math.min(e.length,t.count);for(let r=0;r<n;r++){let n=e[r];t.setXYZ(r,n.x,n.y,n.z||0)}e.length>t.count&&U(`BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry.`),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new Kn);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute)st(`BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.`,this),this.boundingBox.set(new G(-1/0,-1/0,-1/0),new G(1/0,1/0,1/0));else{if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let e=0,n=t.length;e<n;e++){let n=t[e];Sr.setFromBufferAttribute(n),this.morphTargetsRelative?(wr.addVectors(this.boundingBox.min,Sr.min),this.boundingBox.expandByPoint(wr),wr.addVectors(this.boundingBox.max,Sr.max),this.boundingBox.expandByPoint(wr)):(this.boundingBox.expandByPoint(Sr.min),this.boundingBox.expandByPoint(Sr.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&st(`BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.`,this)}}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new _r);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute)st(`BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.`,this),this.boundingSphere.set(new G,1/0);else if(e){let n=this.boundingSphere.center;if(Sr.setFromBufferAttribute(e),t)for(let e=0,n=t.length;e<n;e++){let n=t[e];Cr.setFromBufferAttribute(n),this.morphTargetsRelative?(wr.addVectors(Sr.min,Cr.min),Sr.expandByPoint(wr),wr.addVectors(Sr.max,Cr.max),Sr.expandByPoint(wr)):(Sr.expandByPoint(Cr.min),Sr.expandByPoint(Cr.max))}Sr.getCenter(n);let r=0;for(let t=0,i=e.count;t<i;t++)wr.fromBufferAttribute(e,t),r=Math.max(r,n.distanceToSquared(wr));if(t)for(let i=0,a=t.length;i<a;i++){let a=t[i],o=this.morphTargetsRelative;for(let t=0,i=a.count;t<i;t++)wr.fromBufferAttribute(a,t),o&&(xr.fromBufferAttribute(e,t),wr.add(xr)),r=Math.max(r,n.distanceToSquared(wr))}this.boundingSphere.radius=Math.sqrt(r),isNaN(this.boundingSphere.radius)&&st(`BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.`,this)}}computeTangents(){let e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){st(`BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)`);return}let n=t.position,r=t.normal,i=t.uv,a=this.getAttribute(`tangent`);(a===void 0||a.count!==n.count)&&(a=new ur(new Float32Array(4*n.count),4),this.setAttribute(`tangent`,a));let o=[],s=[],c=new Uint8Array(n.count);for(let e=0;e<n.count;e++)o[e]=new G,s[e]=new G;let l=new G,u=new G,d=new G,f=new W,p=new W,m=new W,h=new G,g=new G;function _(e,t,r){c[e]=c[t]=c[r]=1,l.fromBufferAttribute(n,e),u.fromBufferAttribute(n,t),d.fromBufferAttribute(n,r),f.fromBufferAttribute(i,e),p.fromBufferAttribute(i,t),m.fromBufferAttribute(i,r),u.sub(l),d.sub(l),p.sub(f),m.sub(f);let a=1/(p.x*m.y-m.x*p.y);isFinite(a)&&(h.copy(u).multiplyScalar(m.y).addScaledVector(d,-p.y).multiplyScalar(a),g.copy(d).multiplyScalar(p.x).addScaledVector(u,-m.x).multiplyScalar(a),o[e].add(h),o[t].add(h),o[r].add(h),s[e].add(g),s[t].add(g),s[r].add(g))}let v=this.groups;v.length===0&&(v=[{start:0,count:e.count}]);for(let t=0,n=v.length;t<n;++t){let n=v[t],r=n.start,i=n.count;for(let t=r,n=r+i;t<n;t+=3)_(e.getX(t+0),e.getX(t+1),e.getX(t+2))}let y=new G,b=new G,x=new G,S=new G;function C(e){x.fromBufferAttribute(r,e),S.copy(x);let t=o[e];y.copy(t),y.sub(x.multiplyScalar(x.dot(t))).normalize(),b.crossVectors(S,t);let n=b.dot(s[e])<0?-1:1;a.setXYZW(e,y.x,y.y,y.z,n)}for(let e=0,t=n.count;e<t;++e)c[e]&&C(e);this._transformed=!0}computeVertexNormals(){let e=this.index,t=this.getAttribute(`position`);if(t!==void 0){let n=this.getAttribute(`normal`);if(n===void 0||n.count!==t.count)n=new ur(new Float32Array(t.count*3),3),this.setAttribute(`normal`,n);else for(let e=0,t=n.count;e<t;e++)n.setXYZ(e,0,0,0);let r=new G,i=new G,a=new G,o=new G,s=new G,c=new G,l=new G,u=new G;if(e)for(let d=0,f=e.count;d<f;d+=3){let f=e.getX(d+0),p=e.getX(d+1),m=e.getX(d+2);r.fromBufferAttribute(t,f),i.fromBufferAttribute(t,p),a.fromBufferAttribute(t,m),l.subVectors(a,i),u.subVectors(r,i),l.cross(u),o.fromBufferAttribute(n,f),s.fromBufferAttribute(n,p),c.fromBufferAttribute(n,m),o.add(l),s.add(l),c.add(l),n.setXYZ(f,o.x,o.y,o.z),n.setXYZ(p,s.x,s.y,s.z),n.setXYZ(m,c.x,c.y,c.z)}else for(let e=0,o=t.count;e<o;e+=3)r.fromBufferAttribute(t,e+0),i.fromBufferAttribute(t,e+1),a.fromBufferAttribute(t,e+2),l.subVectors(a,i),u.subVectors(r,i),l.cross(u),n.setXYZ(e+0,l.x,l.y,l.z),n.setXYZ(e+1,l.x,l.y,l.z),n.setXYZ(e+2,l.x,l.y,l.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let e=this.attributes.normal;for(let t=0,n=e.count;t<n;t++)wr.fromBufferAttribute(e,t),wr.normalize(),e.setXYZ(t,wr.x,wr.y,wr.z)}toNonIndexed(){function t(e,t){let n=e.array,r=e.itemSize,i=e.normalized,a=new n.constructor(t.length*r),o=0,s=0;for(let i=0,c=t.length;i<c;i++){o=e.isInterleavedBufferAttribute?t[i]*e.data.stride+e.offset:t[i]*r;for(let e=0;e<r;e++)a[s++]=n[o++]}return new ur(a,r,i)}if(this.index===null)return U(`BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed.`),this;let n=new e,r=this.index.array,i=this.attributes;for(let e in i){let a=t(i[e],r);n.setAttribute(e,a)}let a=this.morphAttributes;for(let e in a){let i=[],o=a[e];for(let e=0,n=o.length;e<n;e++){let n=t(o[e],r);i.push(n)}n.morphAttributes[e]=i}n.morphTargetsRelative=this.morphTargetsRelative;let o=this.groups;for(let e=0,t=o.length;e<t;e++){let t=o[e];n.addGroup(t.start,t.count,t.materialIndex)}return n}toJSON(){let e={metadata:{version:4.7,type:`BufferGeometry`,generator:`BufferGeometry.toJSON`}};if(e.uuid=this.uuid,e.type=this.parameters!==void 0&&this._transformed===!0?`BufferGeometry`:this.type,e.name=this.name,Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let t=this.parameters;for(let n in t)t[n]!==void 0&&(e[n]=t[n]);return e}e.data={attributes:{}};let t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});let n=this.attributes;for(let t in n){let r=n[t];e.data.attributes[t]=r.toJSON(e.data)}let r={},i=!1;for(let t in this.morphAttributes){let n=this.morphAttributes[t],a=[];for(let t=0,r=n.length;t<r;t++){let r=n[t];a.push(r.toJSON(e.data))}a.length>0&&(r[t]=a,i=!0)}i&&(e.data.morphAttributes=r,e.data.morphTargetsRelative=this.morphTargetsRelative);let a=this.groups;a.length>0&&(e.data.groups=JSON.parse(JSON.stringify(a)));let o=this.boundingSphere;return o!==null&&(e.data.boundingSphere=o.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let t={};this.name=e.name;let n=e.index;n!==null&&this.setIndex(n.clone());let r=e.attributes;for(let e in r){let n=r[e];this.setAttribute(e,n.clone(t))}let i=e.morphAttributes;for(let e in i){let n=[],r=i[e];for(let e=0,i=r.length;e<i;e++)n.push(r[e].clone(t));this.morphAttributes[e]=n}this.morphTargetsRelative=e.morphTargetsRelative;let a=e.groups;for(let e=0,t=a.length;e<t;e++){let t=a[e];this.addGroup(t.start,t.count,t.materialIndex)}let o=e.boundingBox;o!==null&&(this.boundingBox=o.clone());let s=e.boundingSphere;return s!==null&&(this.boundingSphere=s.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this._transformed=e._transformed,this}dispose(){this.dispatchEvent({type:`dispose`})}},Er=new G,Dr=new G,Or=new Et,kr=class{constructor(e=new G(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,n,r){return this.normal.set(e,t,n),this.constant=r,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,n){let r=Er.subVectors(n,t).cross(Dr.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(r,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){let e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t,n=!0){let r=e.delta(Er),i=this.normal.dot(r);if(i===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;let a=-(e.start.dot(this.normal)+this.constant)/i;return n===!0&&(a<0||a>1)?null:t.copy(e.start).addScaledVector(r,a)}intersectsLine(e){let t=this.distanceToPoint(e.start),n=this.distanceToPoint(e.end);return t<0&&n>0||n<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){let n=t||Or.getNormalMatrix(e),r=this.coplanarPoint(Er).applyMatrix4(e),i=this.normal.applyMatrix3(n).normalize();return this.constant=-r.dot(i),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(e){return this.normal.fromArray(e.normal),this.constant=e.constant,this}},Ar=0,jr=class extends dt{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:Ar++}),this.uuid=ht(),this.name=``,this.type=`Material`,this.blending=1,this.side=0,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=204,this.blendDst=205,this.blendEquation=100,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new K(0,0,0),this.blendAlpha=0,this.depthFunc=3,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=519,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=Ye,this.stencilZFail=Ye,this.stencilZPass=Ye,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(let t in e){let n=e[t];if(n===void 0){U(`Material: parameter '${t}' has value of undefined.`);continue}let r=this[t];r===void 0?U(`Material: '${t}' is not a property of THREE.${this.type}.`):r&&r.isColor?r.set(n):r&&r.isVector2&&n&&n.isVector2||r&&r.isEuler&&n&&n.isEuler||r&&r.isVector3&&n&&n.isVector3?r.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e==`string`;t&&(e={textures:{},images:{}});let n={metadata:{version:4.7,type:`Material`,generator:`Material.toJSON`}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(n.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(n.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(e).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(e).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(e).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(n.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(n.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(e).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(e).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(e).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(e).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(e).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(e=>e.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function r(e){let t=[];for(let n in e){let r=e[n];delete r.metadata,t.push(r)}return t}if(t){let t=r(e.textures),i=r(e.images);t.length>0&&(n.textures=t),i.length>0&&(n.images=i)}return n}fromJSON(e,t){if(e.uuid!==void 0&&(this.uuid=e.uuid),e.name!==void 0&&(this.name=e.name),e.color!==void 0&&this.color!==void 0&&this.color.setHex(e.color),e.roughness!==void 0&&(this.roughness=e.roughness),e.metalness!==void 0&&(this.metalness=e.metalness),e.sheen!==void 0&&(this.sheen=e.sheen),e.sheenColor!==void 0&&(this.sheenColor=new K().setHex(e.sheenColor)),e.sheenRoughness!==void 0&&(this.sheenRoughness=e.sheenRoughness),e.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(e.emissive),e.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(e.specular),e.specularIntensity!==void 0&&(this.specularIntensity=e.specularIntensity),e.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(e.specularColor),e.shininess!==void 0&&(this.shininess=e.shininess),e.clearcoat!==void 0&&(this.clearcoat=e.clearcoat),e.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=e.clearcoatRoughness),e.diffuseRoughness!==void 0&&(this.diffuseRoughness=e.diffuseRoughness),e.dispersion!==void 0&&(this.dispersion=e.dispersion),e.retroreflectivity!==void 0&&(this.retroreflectivity=e.retroreflectivity),e.iridescence!==void 0&&(this.iridescence=e.iridescence),e.iridescenceIOR!==void 0&&(this.iridescenceIOR=e.iridescenceIOR),e.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum),e.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum),e.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=e.iridescenceThicknessRange[1]),e.transmission!==void 0&&(this.transmission=e.transmission),e.thickness!==void 0&&(this.thickness=e.thickness),e.attenuationDistance!==void 0&&(this.attenuationDistance=e.attenuationDistance),e.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(e.attenuationColor),e.anisotropy!==void 0&&(this.anisotropy=e.anisotropy),e.anisotropyRotation!==void 0&&(this.anisotropyRotation=e.anisotropyRotation),e.fog!==void 0&&(this.fog=e.fog),e.flatShading!==void 0&&(this.flatShading=e.flatShading),e.blending!==void 0&&(this.blending=e.blending),e.combine!==void 0&&(this.combine=e.combine),e.side!==void 0&&(this.side=e.side),e.shadowSide!==void 0&&(this.shadowSide=e.shadowSide),e.opacity!==void 0&&(this.opacity=e.opacity),e.transparent!==void 0&&(this.transparent=e.transparent),e.alphaTest!==void 0&&(this.alphaTest=e.alphaTest),e.alphaHash!==void 0&&(this.alphaHash=e.alphaHash),e.depthFunc!==void 0&&(this.depthFunc=e.depthFunc),e.depthTest!==void 0&&(this.depthTest=e.depthTest),e.depthWrite!==void 0&&(this.depthWrite=e.depthWrite),e.colorWrite!==void 0&&(this.colorWrite=e.colorWrite),e.clippingPlanes!==void 0&&(this.clippingPlanes=e.clippingPlanes.map(e=>new kr().fromJSON(e))),e.clipIntersection!==void 0&&(this.clipIntersection=e.clipIntersection),e.clipShadows!==void 0&&(this.clipShadows=e.clipShadows),e.depthPacking!==void 0&&(this.depthPacking=e.depthPacking),e.blendSrc!==void 0&&(this.blendSrc=e.blendSrc),e.blendDst!==void 0&&(this.blendDst=e.blendDst),e.blendEquation!==void 0&&(this.blendEquation=e.blendEquation),e.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=e.blendSrcAlpha),e.blendDstAlpha!==void 0&&(this.blendDstAlpha=e.blendDstAlpha),e.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=e.blendEquationAlpha),e.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(e.blendColor),e.blendAlpha!==void 0&&(this.blendAlpha=e.blendAlpha),e.stencilWriteMask!==void 0&&(this.stencilWriteMask=e.stencilWriteMask),e.stencilFunc!==void 0&&(this.stencilFunc=e.stencilFunc),e.stencilRef!==void 0&&(this.stencilRef=e.stencilRef),e.stencilFuncMask!==void 0&&(this.stencilFuncMask=e.stencilFuncMask),e.stencilFail!==void 0&&(this.stencilFail=e.stencilFail),e.stencilZFail!==void 0&&(this.stencilZFail=e.stencilZFail),e.stencilZPass!==void 0&&(this.stencilZPass=e.stencilZPass),e.stencilWrite!==void 0&&(this.stencilWrite=e.stencilWrite),e.wireframe!==void 0&&(this.wireframe=e.wireframe),e.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=e.wireframeLinewidth),e.wireframeLinecap!==void 0&&(this.wireframeLinecap=e.wireframeLinecap),e.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=e.wireframeLinejoin),e.rotation!==void 0&&(this.rotation=e.rotation),e.linewidth!==void 0&&(this.linewidth=e.linewidth),e.linecap!==void 0&&(this.linecap=e.linecap),e.linejoin!==void 0&&(this.linejoin=e.linejoin),e.dashSize!==void 0&&(this.dashSize=e.dashSize),e.gapSize!==void 0&&(this.gapSize=e.gapSize),e.scale!==void 0&&(this.scale=e.scale),e.polygonOffset!==void 0&&(this.polygonOffset=e.polygonOffset),e.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=e.polygonOffsetFactor),e.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=e.polygonOffsetUnits),e.dithering!==void 0&&(this.dithering=e.dithering),e.alphaToCoverage!==void 0&&(this.alphaToCoverage=e.alphaToCoverage),e.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=e.premultipliedAlpha),e.forceSinglePass!==void 0&&(this.forceSinglePass=e.forceSinglePass),e.allowOverride!==void 0&&(this.allowOverride=e.allowOverride),e.visible!==void 0&&(this.visible=e.visible),e.toneMapped!==void 0&&(this.toneMapped=e.toneMapped),e.userData!==void 0&&(this.userData=e.userData),e.vertexColors!==void 0&&(this.vertexColors=typeof e.vertexColors==`number`?e.vertexColors>0:e.vertexColors),e.size!==void 0&&(this.size=e.size),e.sizeAttenuation!==void 0&&(this.sizeAttenuation=e.sizeAttenuation),e.map!==void 0&&(this.map=t[e.map]||null),e.matcap!==void 0&&(this.matcap=t[e.matcap]||null),e.alphaMap!==void 0&&(this.alphaMap=t[e.alphaMap]||null),e.bumpMap!==void 0&&(this.bumpMap=t[e.bumpMap]||null),e.bumpScale!==void 0&&(this.bumpScale=e.bumpScale),e.normalMap!==void 0&&(this.normalMap=t[e.normalMap]||null),e.normalMapType!==void 0&&(this.normalMapType=e.normalMapType),e.normalScale!==void 0){let t=e.normalScale;Array.isArray(t)===!1&&(t=[t,t]),this.normalScale=new W().fromArray(t)}return e.displacementMap!==void 0&&(this.displacementMap=t[e.displacementMap]||null),e.displacementScale!==void 0&&(this.displacementScale=e.displacementScale),e.displacementBias!==void 0&&(this.displacementBias=e.displacementBias),e.roughnessMap!==void 0&&(this.roughnessMap=t[e.roughnessMap]||null),e.metalnessMap!==void 0&&(this.metalnessMap=t[e.metalnessMap]||null),e.emissiveMap!==void 0&&(this.emissiveMap=t[e.emissiveMap]||null),e.emissiveIntensity!==void 0&&(this.emissiveIntensity=e.emissiveIntensity),e.specularMap!==void 0&&(this.specularMap=t[e.specularMap]||null),e.specularIntensityMap!==void 0&&(this.specularIntensityMap=t[e.specularIntensityMap]||null),e.specularColorMap!==void 0&&(this.specularColorMap=t[e.specularColorMap]||null),e.envMap!==void 0&&(this.envMap=t[e.envMap]||null),e.envMapRotation!==void 0&&this.envMapRotation.fromArray(e.envMapRotation),e.envMapIntensity!==void 0&&(this.envMapIntensity=e.envMapIntensity),e.reflectivity!==void 0&&(this.reflectivity=e.reflectivity),e.refractionRatio!==void 0&&(this.refractionRatio=e.refractionRatio),e.lightMap!==void 0&&(this.lightMap=t[e.lightMap]||null),e.lightMapIntensity!==void 0&&(this.lightMapIntensity=e.lightMapIntensity),e.aoMap!==void 0&&(this.aoMap=t[e.aoMap]||null),e.aoMapIntensity!==void 0&&(this.aoMapIntensity=e.aoMapIntensity),e.gradientMap!==void 0&&(this.gradientMap=t[e.gradientMap]||null),e.clearcoatMap!==void 0&&(this.clearcoatMap=t[e.clearcoatMap]||null),e.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=t[e.clearcoatRoughnessMap]||null),e.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=t[e.clearcoatNormalMap]||null),e.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new W().fromArray(e.clearcoatNormalScale)),e.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=t[e.diffuseRoughnessMap]||null),e.iridescenceMap!==void 0&&(this.iridescenceMap=t[e.iridescenceMap]||null),e.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=t[e.iridescenceThicknessMap]||null),e.transmissionMap!==void 0&&(this.transmissionMap=t[e.transmissionMap]||null),e.thicknessMap!==void 0&&(this.thicknessMap=t[e.thicknessMap]||null),e.anisotropyMap!==void 0&&(this.anisotropyMap=t[e.anisotropyMap]||null),e.sheenColorMap!==void 0&&(this.sheenColorMap=t[e.sheenColorMap]||null),e.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=t[e.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;let t=e.clippingPlanes,n=null;if(t!==null){let e=t.length;n=Array(e);for(let r=0;r!==e;++r)n[r]=t[r].clone()}return this.clippingPlanes=n,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.allowOverride=e.allowOverride,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:`dispose`})}set needsUpdate(e){e===!0&&this.version++}},Mr=new G,Nr=new G,Pr=new G,Fr=new G,Ir=class{constructor(e=new G,t=new G(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,Mr)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);let n=t.dot(this.direction);return n<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){let t=Mr.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(Mr.copy(this.origin).addScaledVector(this.direction,t),Mr.distanceToSquared(e))}distanceSqToSegment(e,t,n,r){Nr.copy(e).add(t).multiplyScalar(.5),Pr.copy(t).sub(e).normalize(),Fr.copy(this.origin).sub(Nr);let i=e.distanceTo(t)*.5,a=-this.direction.dot(Pr),o=Fr.dot(this.direction),s=-Fr.dot(Pr),c=Fr.lengthSq(),l=Math.abs(1-a*a),u,d,f,p;if(l>0){if(u=a*s-o,d=a*o-s,p=i*l,u>=0){if(d>=-p){if(d<=p){let e=1/l;u*=e,d*=e,f=u*(u+a*d+2*o)+d*(a*u+d+2*s)+c}else d=i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c}else d=-i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c}else d<=-p?(u=Math.max(0,-(-a*i+o)),d=u>0?-i:Math.min(Math.max(-i,-s),i),f=-u*u+d*(d+2*s)+c):d<=p?(u=0,d=Math.min(Math.max(-i,-s),i),f=d*(d+2*s)+c):(u=Math.max(0,-(a*i+o)),d=u>0?i:Math.min(Math.max(-i,-s),i),f=-u*u+d*(d+2*s)+c)}else d=a>0?-i:i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,u),r&&r.copy(Nr).addScaledVector(Pr,d),f}intersectSphere(e,t){if(e.radius<0)return null;Mr.subVectors(e.center,this.origin);let n=Mr.dot(this.direction),r=Mr.dot(Mr)-n*n,i=e.radius*e.radius;if(r>i)return null;let a=Math.sqrt(i-r),o=n-a,s=n+a;return s<0?null:o<0?this.at(s,t):this.at(o,t)}intersectsSphere(e){return e.radius<0?!1:this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){let t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(e.normal)+e.constant)/t;return n>=0?n:null}intersectPlane(e,t){let n=this.distanceToPlane(e);return n===null?null:this.at(n,t)}intersectsPlane(e){let t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let n,r,i,a,o,s,c=1/this.direction.x,l=1/this.direction.y,u=1/this.direction.z,d=this.origin;return c>=0?(n=(e.min.x-d.x)*c,r=(e.max.x-d.x)*c):(n=(e.max.x-d.x)*c,r=(e.min.x-d.x)*c),l>=0?(i=(e.min.y-d.y)*l,a=(e.max.y-d.y)*l):(i=(e.max.y-d.y)*l,a=(e.min.y-d.y)*l),n>a||i>r||((i>n||isNaN(n))&&(n=i),(a<r||isNaN(r))&&(r=a),u>=0?(o=(e.min.z-d.z)*u,s=(e.max.z-d.z)*u):(o=(e.max.z-d.z)*u,s=(e.min.z-d.z)*u),n>s||o>r)||((o>n||n!==n)&&(n=o),(s<r||r!==r)&&(r=s),r<0)?null:this.at(n>=0?n:r,t)}intersectsBox(e){return this.intersectBox(e,Mr)!==null}intersectTriangle(e,t,n,r,i){let a=this.origin,o=this.direction,s=o.x,c=o.y,l=o.z,u=e.x-a.x,d=e.y-a.y,f=e.z-a.z,p=t.x-a.x,m=t.y-a.y,h=t.z-a.z,g=n.x-a.x,_=n.y-a.y,v=n.z-a.z,y=Math.abs(s),b=Math.abs(c),x=Math.abs(l),S,C,w,T,E,D,O,k,A,ee,te,j;if(y>=b&&y>=x?(w=s,D=u,A=p,j=g,s>=0?(S=c,C=l,T=d,E=f,O=m,k=h,ee=_,te=v):(S=l,C=c,T=f,E=d,O=h,k=m,ee=v,te=_)):b>=x?(w=c,D=d,A=m,j=_,c>=0?(S=l,C=s,T=f,E=u,O=h,k=p,ee=v,te=g):(S=s,C=l,T=u,E=f,O=p,k=h,ee=g,te=v)):(w=l,D=f,A=h,j=v,l>=0?(S=s,C=c,T=u,E=d,O=p,k=m,ee=g,te=_):(S=c,C=s,T=d,E=u,O=m,k=p,ee=_,te=g)),w===0)return null;let ne=S/w,M=C/w,N=1/w,re=T-ne*D,ie=E-M*D,P=O-ne*A,ae=k-M*A,F=ee-ne*j,oe=te-M*j,se=F*ae-oe*P,I=re*oe-ie*F,ce=P*ie-ae*re;if(r){if(se<0||I<0||ce<0)return null}else if((se<0||I<0||ce<0)&&(se>0||I>0||ce>0))return null;let le=se+I+ce;if(le===0)return null;let ue=N*(se*D+I*A+ce*j);return(le>0?ue<0:ue>0)?null:this.at(ue/le,i)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},Lr=class extends jr{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type=`MeshBasicMaterial`,this.color=new K(0xffffff),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new rn,this.combine=0,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}},Rr=new qt,zr=new Ir,Br=new _r,Vr=new G,Hr=new G,Ur=new G,Wr=new G,Gr=new G,Kr=new G,qr=new G,Jr=new G,Yr=class extends xn{constructor(e=new Tr,t=new Lr){super(),this.isMesh=!0,this.type=`Mesh`,this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.morphTargetInfluences=e.morphTargetInfluences===void 0?void 0:e.morphTargetInfluences.slice(),this.morphTargetDictionary=e.morphTargetDictionary===void 0?void 0:Object.assign({},e.morphTargetDictionary),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}updateMorphTargets(){let e=this.geometry.morphAttributes,t=Object.keys(e);if(t.length>0){let n=e[t[0]];if(n!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let e=0,t=n.length;e<t;e++){let t=n[e].name||String(e);this.morphTargetInfluences.push(0),this.morphTargetDictionary[t]=e}}}}getVertexPosition(e,t){let n=this.geometry,r=n.attributes.position,i=n.morphAttributes.position,a=n.morphTargetsRelative;t.fromBufferAttribute(r,e);let o=this.morphTargetInfluences;if(i&&o){Kr.set(0,0,0);for(let n=0,r=i.length;n<r;n++){let r=o[n],s=i[n];r!==0&&(Gr.fromBufferAttribute(s,e),a?Kr.addScaledVector(Gr,r):Kr.addScaledVector(Gr.sub(t),r))}t.add(Kr)}return t}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,r=this.material,i=this.matrixWorld;r!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),Br.copy(n.boundingSphere),Br.applyMatrix4(i),zr.copy(e.ray).recast(e.near),Br.containsPoint(zr.origin)===!1&&(zr.intersectSphere(Br,Vr)===null||zr.origin.distanceToSquared(Vr)>(e.far-e.near)**2)||(Rr.copy(i).invert(),zr.copy(e.ray).applyMatrix4(Rr),(n.boundingBox===null||zr.intersectsBox(n.boundingBox)!==!1)&&this._computeIntersections(e,t,zr)))}_computeIntersections(e,t,n){let r,i=this.geometry,a=this.material,o=i.index,s=i.attributes.position,c=i.attributes.uv,l=i.attributes.uv1,u=i.attributes.normal,d=i.groups,f=i.drawRange;if(o!==null){if(Array.isArray(a))for(let i=0,s=d.length;i<s;i++){let s=d[i],p=a[s.materialIndex],m=Math.max(s.start,f.start),h=Math.min(o.count,Math.min(s.start+s.count,f.start+f.count));for(let i=m,a=h;i<a;i+=3){let a=o.getX(i),d=o.getX(i+1),f=o.getX(i+2);r=Zr(this,p,e,n,c,l,u,a,d,f),r&&(r.faceIndex=Math.floor(i/3),r.face.materialIndex=s.materialIndex,t.push(r))}}else{let i=Math.max(0,f.start),s=Math.min(o.count,f.start+f.count);for(let d=i,f=s;d<f;d+=3){let i=o.getX(d),s=o.getX(d+1),f=o.getX(d+2);r=Zr(this,a,e,n,c,l,u,i,s,f),r&&(r.faceIndex=Math.floor(d/3),t.push(r))}}}else if(s!==void 0){if(Array.isArray(a))for(let i=0,o=d.length;i<o;i++){let o=d[i],p=a[o.materialIndex],m=Math.max(o.start,f.start),h=Math.min(s.count,Math.min(o.start+o.count,f.start+f.count));for(let i=m,a=h;i<a;i+=3){let a=i,s=i+1,d=i+2;r=Zr(this,p,e,n,c,l,u,a,s,d),r&&(r.faceIndex=Math.floor(i/3),r.face.materialIndex=o.materialIndex,t.push(r))}}else{let i=Math.max(0,f.start),o=Math.min(s.count,f.start+f.count);for(let s=i,d=o;s<d;s+=3){let i=s,o=s+1,d=s+2;r=Zr(this,a,e,n,c,l,u,i,o,d),r&&(r.faceIndex=Math.floor(s/3),t.push(r))}}}}};function Xr(e,t,n,r,i,a,o,s){let c;if(c=t.side===1?r.intersectTriangle(o,a,i,!0,s):r.intersectTriangle(i,a,o,t.side===0,s),c===null)return null;Jr.copy(s),Jr.applyMatrix4(e.matrixWorld);let l=n.ray.origin.distanceTo(Jr);return l<n.near||l>n.far?null:{distance:l,point:Jr.clone(),object:e}}function Zr(e,t,n,r,i,a,o,s,c,l){e.getVertexPosition(s,Hr),e.getVertexPosition(c,Ur),e.getVertexPosition(l,Wr);let u=Xr(e,t,n,r,Hr,Ur,Wr,qr);if(u){let e=new G;Gn.getBarycoord(qr,Hr,Ur,Wr,e),i&&(u.uv=Gn.getInterpolatedAttribute(i,s,c,l,e,new W)),a&&(u.uv1=Gn.getInterpolatedAttribute(a,s,c,l,e,new W)),o&&(u.normal=Gn.getInterpolatedAttribute(o,s,c,l,e,new G),u.normal.dot(r.direction)>0&&u.normal.multiplyScalar(-1));let t={a:s,b:c,c:l,normal:new G,materialIndex:0};Gn.getNormal(Hr,Ur,Wr,t.normal),u.face=t,u.barycoord=e}return u}var Qr=new Ht,$r=new Ht,ei=new Ht,ti=new Ht,ni=new qt,ri=new G,ii=new _r,ai=new qt,oi=new Ir,si=class extends Yr{constructor(e,t){super(e,t),this.isSkinnedMesh=!0,this.type=`SkinnedMesh`,this.bindMode=d,this.bindMatrix=new qt,this.bindMatrixInverse=new qt,this.boundingBox=null,this.boundingSphere=null}computeBoundingBox(){let e=this.geometry;this.boundingBox===null&&(this.boundingBox=new Kn),this.boundingBox.makeEmpty();let t=e.getAttribute(`position`);for(let e=0;e<t.count;e++)this.getVertexPosition(e,ri),this.boundingBox.expandByPoint(ri)}computeBoundingSphere(){let e=this.geometry;this.boundingSphere===null&&(this.boundingSphere=new _r),this.boundingSphere.makeEmpty();let t=e.getAttribute(`position`);for(let e=0;e<t.count;e++)this.getVertexPosition(e,ri),this.boundingSphere.expandByPoint(ri)}copy(e,t){return super.copy(e,t),this.bindMode=e.bindMode,this.bindMatrix.copy(e.bindMatrix),this.bindMatrixInverse.copy(e.bindMatrixInverse),this.skeleton=e.skeleton,this.boundingBox=e.boundingBox===null?null:e.boundingBox.clone(),this.boundingSphere=e.boundingSphere===null?null:e.boundingSphere.clone(),this}raycast(e,t){let n=this.material,r=this.matrixWorld;n!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),ii.copy(this.boundingSphere),ii.applyMatrix4(r),e.ray.intersectsSphere(ii)!==!1&&(ai.copy(r).invert(),oi.copy(e.ray).applyMatrix4(ai),(this.boundingBox===null||oi.intersectsBox(this.boundingBox)!==!1)&&this._computeIntersections(e,t,oi)))}getVertexPosition(e,t){return super.getVertexPosition(e,t),this.applyBoneTransform(e,t),t}bind(e,t){this.skeleton=e,t===void 0&&(this.updateMatrixWorld(!0),this.skeleton.calculateInverses(),t=this.matrixWorld),this.bindMatrix.copy(t),this.bindMatrixInverse.copy(t).invert()}pose(){this.skeleton.pose()}normalizeSkinWeights(){let e=new Ht,t=this.geometry.attributes.skinWeight;for(let n=0,r=t.count;n<r;n++){e.fromBufferAttribute(t,n);let r=1/e.manhattanLength();r===1/0?e.set(1,0,0,0):e.multiplyScalar(r),t.setXYZW(n,e.x,e.y,e.z,e.w)}}updateMatrixWorld(e){super.updateMatrixWorld(e),this.bindMode===`attached`?this.bindMatrixInverse.copy(this.matrixWorld).invert():this.bindMode===`detached`?this.bindMatrixInverse.copy(this.bindMatrix).invert():U(`SkinnedMesh: Unrecognized bindMode: `+this.bindMode)}applyBoneTransform(e,t){let n=this.skeleton,r=this.geometry;$r.fromBufferAttribute(r.attributes.skinIndex,e),ei.fromBufferAttribute(r.attributes.skinWeight,e),t.isVector4?(Qr.copy(t),t.set(0,0,0,0)):(Qr.set(t.x,t.y,t.z,1),t.set(0,0,0)),Qr.applyMatrix4(this.bindMatrix);for(let e=0;e<4;e++){let r=ei.getComponent(e);if(r!==0){let i=$r.getComponent(e);ni.multiplyMatrices(n.bones[i].matrixWorld,n.boneInverses[i]),t.addScaledVector(ti.copy(Qr).applyMatrix4(ni),r)}}return t.isVector4&&(t.w=Qr.w),t.applyMatrix4(this.bindMatrixInverse)}},ci=class extends xn{constructor(){super(),this.isBone=!0,this.type=`Bone`}},li=class extends Vt{constructor(e=null,t=1,n=1,r,i,a,o,s,c=h,l=h,u,d){super(null,a,o,s,c,l,r,i,u,d),this.isDataTexture=!0,this.image={data:e,width:t,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}},ui=new qt,di=new qt,fi=class e{constructor(e=[],t=[]){this.uuid=ht(),this.bones=e.slice(0),this.boneInverses=t,this.boneMatrices=null,this.previousBoneMatrices=null,this.boneTexture=null,this.previousBoneTexture=null,this.init()}init(){let e=this.bones,t=this.boneInverses;if(this.boneMatrices=new Float32Array(e.length*16),t.length===0)this.calculateInverses();else if(e.length!==t.length){U(`Skeleton: Number of inverse bone matrices does not match amount of bones.`),this.boneInverses=[];for(let e=0,t=this.bones.length;e<t;e++)this.boneInverses.push(new qt)}}calculateInverses(){this.boneInverses.length=0;for(let e=0,t=this.bones.length;e<t;e++){let t=new qt;this.bones[e]&&t.copy(this.bones[e].matrixWorld).invert(),this.boneInverses.push(t)}}pose(){for(let e=0,t=this.bones.length;e<t;e++){let t=this.bones[e];t&&t.matrixWorld.copy(this.boneInverses[e]).invert()}for(let e=0,t=this.bones.length;e<t;e++){let t=this.bones[e];t&&(t.parent&&t.parent.isBone?(t.matrix.copy(t.parent.matrixWorld).invert(),t.matrix.multiply(t.matrixWorld)):t.matrix.copy(t.matrixWorld),t.matrix.decompose(t.position,t.quaternion,t.scale))}}update(){let e=this.bones,t=this.boneInverses,n=this.boneMatrices,r=this.boneTexture;for(let r=0,i=e.length;r<i;r++){let i=e[r]?e[r].matrixWorld:di;ui.multiplyMatrices(i,t[r]),ui.toArray(n,r*16)}r!==null&&(r.needsUpdate=!0)}clone(){return new e(this.bones,this.boneInverses)}computeBoneTexture(){let e=Math.sqrt(this.bones.length*4);e=Math.ceil(e/4)*4,e=Math.max(e,4);let t=new Float32Array(e*e*4);t.set(this.boneMatrices);let n=new li(t,e,e,N,D);return n.needsUpdate=!0,this.boneMatrices=t,this.boneTexture=n,this}getBoneByName(e){for(let t=0,n=this.bones.length;t<n;t++){let n=this.bones[t];if(n.name===e)return n}}dispose(){this.boneTexture!==null&&(this.boneTexture.dispose(),this.boneTexture=null),this.previousBoneTexture!==null&&(this.previousBoneTexture.dispose(),this.previousBoneTexture=null)}fromJSON(e,t){this.uuid=e.uuid;for(let n=0,r=e.bones.length;n<r;n++){let r=e.bones[n],i=t[r];i===void 0&&(U(`Skeleton: No bone found with UUID:`,r),i=new ci),this.bones.push(i),this.boneInverses.push(new qt().fromArray(e.boneInverses[n]))}return this.init(),this}toJSON(){let e={metadata:{version:4.7,type:`Skeleton`,generator:`Skeleton.toJSON`},bones:[],boneInverses:[]};e.uuid=this.uuid;let t=this.bones,n=this.boneInverses;for(let r=0,i=t.length;r<i;r++){let i=t[r];e.bones.push(i.uuid);let a=n[r];e.boneInverses.push(a.toArray())}return e}},pi=class extends ur{constructor(e,t,n,r=1){super(e,t,n),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=r}copy(e){return super.copy(e),this.meshPerAttribute=e.meshPerAttribute,this}toJSON(){let e=super.toJSON();return e.meshPerAttribute=this.meshPerAttribute,e.isInstancedBufferAttribute=!0,e}},mi=new qt,hi=new qt,gi=[],_i=new Kn,vi=new qt,yi=new Yr,bi=new _r,xi=class extends Yr{constructor(e,t,n){super(e,t),this.isInstancedMesh=!0,this.instanceMatrix=new pi(new Float32Array(n*16),16),this.instanceColor=null,this.morphTexture=null,this.count=n,this.boundingBox=null,this.boundingSphere=null;for(let e=0;e<n;e++)this.setMatrixAt(e,vi)}computeBoundingBox(){let e=this.geometry,t=this.count;this.boundingBox===null&&(this.boundingBox=new Kn),e.boundingBox===null&&e.computeBoundingBox(),this.boundingBox.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,mi),_i.copy(e.boundingBox).applyMatrix4(mi),this.boundingBox.union(_i)}computeBoundingSphere(){let e=this.geometry,t=this.count;this.boundingSphere===null&&(this.boundingSphere=new _r),e.boundingSphere===null&&e.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,mi),bi.copy(e.boundingSphere).applyMatrix4(mi),this.boundingSphere.union(bi)}copy(e,t){return super.copy(e,t),this.instanceMatrix.copy(e.instanceMatrix),this.morphTexture=e.morphTexture===null?null:e.morphTexture.clone(),this.instanceColor=e.instanceColor===null?null:e.instanceColor.clone(),this.count=e.count,this.boundingBox=e.boundingBox===null?null:e.boundingBox.clone(),this.boundingSphere=e.boundingSphere===null?null:e.boundingSphere.clone(),this}getColorAt(e,t){return this.instanceColor===null?t.setRGB(1,1,1):t.fromArray(this.instanceColor.array,e*3)}getMatrixAt(e,t){return t.fromArray(this.instanceMatrix.array,e*16)}getMorphAt(e,t){let n=t.morphTargetInfluences,r=this.morphTexture.source.data.data,i=e*(n.length+1)+1;for(let e=0;e<n.length;e++)n[e]=r[i+e]}raycast(e,t){let n=this.matrixWorld,r=this.count;if(yi.geometry=this.geometry,yi.material=this.material,yi.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),bi.copy(this.boundingSphere),bi.applyMatrix4(n),e.ray.intersectsSphere(bi)!==!1))for(let i=0;i<r;i++){this.getMatrixAt(i,mi),hi.multiplyMatrices(n,mi),yi.matrixWorld=hi,yi.raycast(e,gi);for(let e=0,n=gi.length;e<n;e++){let n=gi[e];n.instanceId=i,n.object=this,t.push(n)}gi.length=0}}setColorAt(e,t){return this.instanceColor===null&&(this.instanceColor=new pi(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),t.toArray(this.instanceColor.array,e*3),this}setMatrixAt(e,t){return t.toArray(this.instanceMatrix.array,e*16),this}setMorphAt(e,t){let n=t.morphTargetInfluences,r=n.length+1;this.morphTexture===null&&(this.morphTexture=new li(new Float32Array(r*this.count),r,this.count,P,D));let i=this.morphTexture.source.data.data,a=0;for(let e=0;e<n.length;e++)a+=n[e];let o=this.geometry.morphTargetsRelative?1:1-a,s=r*e;return i[s]=o,i.set(n,s+1),this}updateMorphTargets(){}dispose(){super.dispose(),this.instanceMatrix.dispose(),this.instanceColor!==null&&this.instanceColor.dispose(),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null)}},Si=new _r,Ci=new W(.5,.5),wi=new G,Ti=class{constructor(e=new kr,t=new kr,n=new kr,r=new kr,i=new kr,a=new kr){this.planes=[e,t,n,r,i,a]}set(e,t,n,r,i,a){let o=this.planes;return o[0].copy(e),o[1].copy(t),o[2].copy(n),o[3].copy(r),o[4].copy(i),o[5].copy(a),this}copy(e){let t=this.planes;for(let n=0;n<6;n++)t[n].copy(e.planes[n]);return this}setFromProjectionMatrix(e,t=$e,n=!1){let r=this.planes,i=e.elements,a=i[0],o=i[1],s=i[2],c=i[3],l=i[4],u=i[5],d=i[6],f=i[7],p=i[8],m=i[9],h=i[10],g=i[11],_=i[12],v=i[13],y=i[14],b=i[15];if(r[0].setComponents(c-a,f-l,g-p,b-_).normalize(),r[1].setComponents(c+a,f+l,g+p,b+_).normalize(),r[2].setComponents(c+o,f+u,g+m,b+v).normalize(),r[3].setComponents(c-o,f-u,g-m,b-v).normalize(),n)r[4].setComponents(s,d,h,y).normalize(),r[5].setComponents(c-s,f-d,g-h,b-y).normalize();else if(r[4].setComponents(c-s,f-d,g-h,b-y).normalize(),t===2e3)r[5].setComponents(c+s,f+d,g+h,b+y).normalize();else if(t===2001)r[5].setComponents(s,d,h,y).normalize();else throw Error(`THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: `+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),Si.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{let t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),Si.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(Si)}intersectsSprite(e){return Si.center.set(0,0,0),Si.radius=.7071067811865476+Ci.distanceTo(e.center),Si.applyMatrix4(e.matrixWorld),this.intersectsSphere(Si)}intersectsSphere(e){let t=this.planes,n=e.center,r=-e.radius;for(let e=0;e<6;e++)if(t[e].distanceToPoint(n)<r)return!1;return!0}intersectsBox(e){let t=this.planes;for(let n=0;n<6;n++){let r=t[n];if(wi.x=r.normal.x>0?e.max.x:e.min.x,wi.y=r.normal.y>0?e.max.y:e.min.y,wi.z=r.normal.z>0?e.max.z:e.min.z,r.distanceToPoint(wi)<0)return!1}return!0}containsPoint(e){let t=this.planes;for(let n=0;n<6;n++)if(t[n].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}},Ei=new qt,Di=class e{constructor(){this.coordinateSystem=$e,this._frustums=[],this._count=0}setFromArrayCamera(e){let t=e.cameras,n=this._frustums;for(let e=0;e<t.length;e++){let r=t[e];Ei.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),n[e]===void 0&&(n[e]=new Ti),n[e].setFromProjectionMatrix(Ei,r.coordinateSystem,r.reversedDepth)}return this._count=t.length,this}getFrustum(e){return this._frustums[e]}intersectsObject(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsObject(e))return!0;return!1}intersectsSprite(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSprite(e))return!0;return!1}intersectsSphere(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSphere(e))return!0;return!1}intersectsBox(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsBox(e))return!0;return!1}containsPoint(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].containsPoint(e))return!0;return!1}copy(e){this.coordinateSystem=e.coordinateSystem;let t=this._frustums,n=e._frustums;for(let r=0;r<e._count;r++)t[r]===void 0&&(t[r]=new Ti),t[r].copy(n[r]);return this._count=e._count,this}clone(){return new e().copy(this)}},Oi=class extends Vt{constructor(e=[],t=301,n,r,i,a,o,s,c,l){super(e,t,n,r,i,a,o,s,c,l),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}},ki=class extends Vt{constructor(e,t,n,r,i,a,o,s,c){super(e,t,n,r,i,a,o,s,c),this.isCanvasTexture=!0,this.needsUpdate=!0}},Ai=class extends Vt{constructor(e,t,n=E,r,i,a,o=h,s=h,c,l=re,u=1){if(l!==1026&&l!==1027)throw Error(`THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat`);super({width:e,height:t,depth:u},r,i,a,o,s,l,n,c),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new Lt(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){let t=super.toJSON(e);return t.compareFunction=this.compareFunction,t}},ji=class extends Ai{constructor(e,t=E,n=301,r,i,a=h,o=h,s,c=re){let l={width:e,height:e,depth:1},u=[l,l,l,l,l,l];super(e,e,t,n,r,i,a,o,s,c),this.image=u,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(e){this.image=e}},Mi=class extends Vt{constructor(e=null){super(),this.sourceTexture=e,this.isExternalTexture=!0}copy(e){return super.copy(e),this.sourceTexture=e.sourceTexture,this}},Ni=class e extends Tr{constructor(e=1,t=1,n=1,r=1,i=1,a=1){super(),this.type=`BoxGeometry`,this.parameters={width:e,height:t,depth:n,widthSegments:r,heightSegments:i,depthSegments:a};let o=this;r=Math.floor(r),i=Math.floor(i),a=Math.floor(a);let s=[],c=[],l=[],u=[],d=0,f=0;p(`z`,`y`,`x`,-1,-1,n,t,e,a,i,0),p(`z`,`y`,`x`,1,-1,n,t,-e,a,i,1),p(`x`,`z`,`y`,1,1,e,n,t,r,a,2),p(`x`,`z`,`y`,1,-1,e,n,-t,r,a,3),p(`x`,`y`,`z`,1,-1,e,t,n,r,i,4),p(`x`,`y`,`z`,-1,-1,e,t,-n,r,i,5),this.setIndex(s),this.setAttribute(`position`,new pr(c,3)),this.setAttribute(`normal`,new pr(l,3)),this.setAttribute(`uv`,new pr(u,2));function p(e,t,n,r,i,a,p,m,h,g,_){let v=a/h,y=p/g,b=a/2,x=p/2,S=m/2,C=h+1,w=g+1,T=0,E=0,D=new G;for(let a=0;a<w;a++){let o=a*y-x;for(let s=0;s<C;s++)D[e]=(s*v-b)*r,D[t]=o*i,D[n]=S,c.push(D.x,D.y,D.z),D[e]=0,D[t]=0,D[n]=m>0?1:-1,l.push(D.x,D.y,D.z),u.push(s/h),u.push(1-a/g),T+=1}for(let e=0;e<g;e++)for(let t=0;t<h;t++){let n=d+t+C*e,r=d+t+C*(e+1),i=d+(t+1)+C*(e+1),a=d+(t+1)+C*e;s.push(n,r,a),s.push(r,i,a),E+=6}o.addGroup(f,E,_),f+=E,d+=T}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}},Pi=class e extends Tr{constructor(e=1,t=1,n=4,r=8,i=1){super(),this.type=`CapsuleGeometry`,this.parameters={radius:e,height:t,capSegments:n,radialSegments:r,heightSegments:i},t=Math.max(0,t),n=Math.max(1,Math.floor(n)),r=Math.max(3,Math.floor(r)),i=Math.max(1,Math.floor(i));let a=[],o=[],s=[],c=[],l=t/2,u=Math.PI/2*e,d=t,f=2*u+d,p=n*2+i,m=r+1,h=new G,g=new G;for(let _=0;_<=p;_++){let v=0,y=0,b=0,x=0;if(_<=n){let t=_/n,r=t*Math.PI/2;y=-l-e*Math.cos(r),b=e*Math.sin(r),x=-e*Math.cos(r),v=t*u}else if(_<=n+i){let r=(_-n)/i;y=-l+r*t,b=e,x=0,v=u+r*d}else{let t=(_-n-i)/n,r=t*Math.PI/2;y=l+e*Math.sin(r),b=e*Math.cos(r),x=e*Math.sin(r),v=u+d+t*u}let S=Math.max(0,Math.min(1,v/f)),C=0;_===0?C=.5/r:_===p&&(C=-.5/r);for(let e=0;e<=r;e++){let t=e/r,n=t*Math.PI*2,i=Math.sin(n),a=Math.cos(n);g.x=-b*a,g.y=y,g.z=b*i,o.push(g.x,g.y,g.z),h.set(-b*a,x,b*i),h.normalize(),s.push(h.x,h.y,h.z),c.push(t+C,S)}if(_>0){let e=(_-1)*m;for(let t=0;t<r;t++){let n=e+t,r=e+t+1,i=_*m+t,o=_*m+t+1;a.push(n,r,i),a.push(r,o,i)}}}this.setIndex(a),this.setAttribute(`position`,new pr(o,3)),this.setAttribute(`normal`,new pr(s,3)),this.setAttribute(`uv`,new pr(c,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.radius,t.height,t.capSegments,t.radialSegments,t.heightSegments)}},Fi=class e extends Tr{constructor(e=1,t=32,n=0,r=Math.PI*2){super(),this.type=`CircleGeometry`,this.parameters={radius:e,segments:t,thetaStart:n,thetaLength:r},t=Math.max(3,t);let i=[],a=[],o=[],s=[],c=new G,l=new W;a.push(0,0,0),o.push(0,0,1),s.push(.5,.5);for(let i=0,u=3;i<=t;i++,u+=3){let d=n+i/t*r;c.x=e*Math.cos(d),c.y=e*Math.sin(d),a.push(c.x,c.y,c.z),o.push(0,0,1),l.x=(a[u]/e+1)/2,l.y=(a[u+1]/e+1)/2,s.push(l.x,l.y)}for(let e=1;e<=t;e++)i.push(e,e+1,0);this.setIndex(i),this.setAttribute(`position`,new pr(a,3)),this.setAttribute(`normal`,new pr(o,3)),this.setAttribute(`uv`,new pr(s,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.radius,t.segments,t.thetaStart,t.thetaLength)}},Ii=class e extends Tr{constructor(e=1,t=1,n=1,r=32,i=1,a=!1,o=0,s=Math.PI*2){super(),this.type=`CylinderGeometry`,this.parameters={radiusTop:e,radiusBottom:t,height:n,radialSegments:r,heightSegments:i,openEnded:a,thetaStart:o,thetaLength:s};let c=this;r=Math.floor(r),i=Math.floor(i);let l=[],u=[],d=[],f=[],p=0,m=[],h=n/2,g=0;_(),a===!1&&(e>0&&v(!0),t>0&&v(!1)),this.setIndex(l),this.setAttribute(`position`,new pr(u,3)),this.setAttribute(`normal`,new pr(d,3)),this.setAttribute(`uv`,new pr(f,2));function _(){let a=new G,_=new G,v=0,y=(t-e)/n;for(let c=0;c<=i;c++){let l=[],g=c/i,v=g*(t-e)+e;for(let e=0;e<=r;e++){let t=e/r,i=t*s+o,c=Math.sin(i),m=Math.cos(i);_.x=v*c,_.y=-g*n+h,_.z=v*m,u.push(_.x,_.y,_.z),a.set(c,y,m).normalize(),d.push(a.x,a.y,a.z),f.push(t,1-g),l.push(p++)}m.push(l)}for(let n=0;n<r;n++)for(let r=0;r<i;r++){let a=m[r][n],o=m[r+1][n],s=m[r+1][n+1],c=m[r][n+1];(e>0||r!==0)&&(l.push(a,o,c),v+=3),(t>0||r!==i-1)&&(l.push(o,s,c),v+=3)}c.addGroup(g,v,0),g+=v}function v(n){let i=p,a=new W,m=new G,_=0,v=n===!0?e:t,y=n===!0?1:-1;for(let e=1;e<=r;e++)u.push(0,h*y,0),d.push(0,y,0),f.push(.5,.5),p++;let b=p;for(let e=0;e<=r;e++){let t=e/r*s+o,n=Math.cos(t),i=Math.sin(t);m.x=v*i,m.y=h*y,m.z=v*n,u.push(m.x,m.y,m.z),d.push(0,y,0),a.x=n*.5+.5,a.y=i*.5*y+.5,f.push(a.x,a.y),p++}for(let e=0;e<r;e++){let t=i+e,r=b+e;n===!0?l.push(r,r+1,t):l.push(r+1,r,t),_+=3}c.addGroup(g,_,n===!0?1:2),g+=_}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.radiusTop,t.radiusBottom,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}},Li=class e extends Ii{constructor(e=1,t=1,n=32,r=1,i=!1,a=0,o=Math.PI*2){super(0,e,t,n,r,i,a,o),this.type=`ConeGeometry`,this.parameters={radius:e,height:t,radialSegments:n,heightSegments:r,openEnded:i,thetaStart:a,thetaLength:o}}static fromJSON(t){return new e(t.radius,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}},Ri=class{constructor(){this.type=`Curve`,this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){U(`Curve: .getPoint() not implemented.`)}getPointAt(e,t){let n=this.getUtoTmapping(e);return this.getPoint(n,t)}getPoints(e=5){let t=[];for(let n=0;n<=e;n++)t.push(this.getPoint(n/e));return t}getSpacedPoints(e=5){let t=[];for(let n=0;n<=e;n++)t.push(this.getPointAt(n/e));return t}getLength(){let e=this.getLengths();return e[e.length-1]}getLengths(e=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===e+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let t=[],n,r=this.getPoint(0),i=0;t.push(0);for(let a=1;a<=e;a++)n=this.getPoint(a/e),i+=n.distanceTo(r),t.push(i),r=n;return this.cacheArcLengths=t,t}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(e,t=null){let n=this.getLengths(),r=0,i=n.length,a;a=t||e*n[i-1];let o=0,s=i-1,c;for(;o<=s;)if(r=Math.floor(o+(s-o)/2),c=n[r]-a,c<0)o=r+1;else if(c>0)s=r-1;else{s=r;break}if(r=s,n[r]===a)return r/(i-1);let l=n[r],u=n[r+1]-l,d=(a-l)/u;return(r+d)/(i-1)}getTangent(e,t){let n=1e-4,r=e-n,i=e+n;r<0&&(r=0),i>1&&(i=1);let a=this.getPoint(r),o=this.getPoint(i),s=t||(a.isVector2?new W:new G);return s.copy(o).sub(a).normalize(),s}getTangentAt(e,t){let n=this.getUtoTmapping(e);return this.getTangent(n,t)}computeFrenetFrames(e,t=!1){let n=new G,r=[],i=[],a=[],o=new G,s=new qt;for(let t=0;t<=e;t++){let n=t/e;r[t]=this.getTangentAt(n,new G)}i[0]=new G,a[0]=new G;let c=Number.MAX_VALUE,l=Math.abs(r[0].x),u=Math.abs(r[0].y),d=Math.abs(r[0].z);l<=c&&(c=l,n.set(1,0,0)),u<=c&&(c=u,n.set(0,1,0)),d<=c&&n.set(0,0,1),o.crossVectors(r[0],n).normalize(),i[0].crossVectors(r[0],o),a[0].crossVectors(r[0],i[0]);for(let t=1;t<=e;t++){if(i[t]=i[t-1].clone(),a[t]=a[t-1].clone(),o.crossVectors(r[t-1],r[t]),o.length()>2**-52){o.normalize();let e=Math.acos(gt(r[t-1].dot(r[t]),-1,1));i[t].applyMatrix4(s.makeRotationAxis(o,e))}a[t].crossVectors(r[t],i[t])}if(t===!0){let t=Math.acos(gt(i[0].dot(i[e]),-1,1));t/=e,r[0].dot(o.crossVectors(i[0],i[e]))>0&&(t=-t);for(let n=1;n<=e;n++)i[n].applyMatrix4(s.makeRotationAxis(r[n],t*n)),a[n].crossVectors(r[n],i[n])}return{tangents:r,normals:i,binormals:a}}clone(){return new this.constructor().copy(this)}copy(e){return this.arcLengthDivisions=e.arcLengthDivisions,this.cacheArcLengths=null,this}toJSON(){let e={metadata:{version:4.7,type:`Curve`,generator:`Curve.toJSON`}};return e.arcLengthDivisions=this.arcLengthDivisions,e.type=this.type,e}fromJSON(e){return this.arcLengthDivisions=e.arcLengthDivisions,this.cacheArcLengths=null,this}},zi=class extends Ri{constructor(e=0,t=0,n=1,r=1,i=0,a=Math.PI*2,o=!1,s=0){super(),this.isEllipseCurve=!0,this.type=`EllipseCurve`,this.aX=e,this.aY=t,this.xRadius=n,this.yRadius=r,this.aStartAngle=i,this.aEndAngle=a,this.aClockwise=o,this.aRotation=s}getPoint(e,t=new W){let n=t,r=Math.PI*2,i=this.aEndAngle-this.aStartAngle,a=Math.abs(i)<2**-52;for(;i<0;)i+=r;for(;i>r;)i-=r;i<2**-52&&(i=a?0:r),this.aClockwise===!0&&!a&&(i===r?i=-r:i-=r);let o=this.aStartAngle+e*i,s=this.aX+this.xRadius*Math.cos(o),c=this.aY+this.yRadius*Math.sin(o);if(this.aRotation!==0){let e=Math.cos(this.aRotation),t=Math.sin(this.aRotation),n=s-this.aX,r=c-this.aY;s=n*e-r*t+this.aX,c=n*t+r*e+this.aY}return n.set(s,c)}copy(e){return super.copy(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}toJSON(){let e=super.toJSON();return e.aX=this.aX,e.aY=this.aY,e.xRadius=this.xRadius,e.yRadius=this.yRadius,e.aStartAngle=this.aStartAngle,e.aEndAngle=this.aEndAngle,e.aClockwise=this.aClockwise,e.aRotation=this.aRotation,e}fromJSON(e){return super.fromJSON(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}},Bi=class extends zi{constructor(e,t,n,r,i,a){super(e,t,n,n,r,i,a),this.isArcCurve=!0,this.type=`ArcCurve`}};function Vi(){let e=0,t=0,n=0,r=0;function i(i,a,o,s){e=i,t=o,n=-3*i+3*a-2*o-s,r=2*i-2*a+o+s}return{initCatmullRom:function(e,t,n,r,a){i(t,n,a*(n-e),a*(r-t))},initNonuniformCatmullRom:function(e,t,n,r,a,o,s){let c=(t-e)/a-(n-e)/(a+o)+(n-t)/o,l=(n-t)/o-(r-t)/(o+s)+(r-n)/s;c*=o,l*=o,i(t,n,c,l)},calc:function(i){let a=i*i,o=a*i;return e+t*i+n*a+r*o}}}var Hi=new G,Ui=new G,Wi=new Vi,Gi=new Vi,Ki=new Vi,qi=class extends Ri{constructor(e=[],t=!1,n=`centripetal`,r=.5){super(),this.isCatmullRomCurve3=!0,this.type=`CatmullRomCurve3`,this.points=e,this.closed=t,this.curveType=n,this.tension=r}getPoint(e,t=new G){let n=t,r=this.points,i=r.length,a=(i-+!this.closed)*e,o=Math.floor(a),s=a-o;this.closed?o+=o>0?0:(Math.floor(Math.abs(o)/i)+1)*i:s===0&&o===i-1&&(o=i-2,s=1);let c,l;this.closed||o>0?c=r[(o-1)%i]:(Ui.subVectors(r[0],r[1]).add(r[0]),c=Ui);let u=r[o%i],d=r[(o+1)%i];if(this.closed||o+2<i?l=r[(o+2)%i]:(Hi.subVectors(r[i-1],r[i-2]).add(r[i-1]),l=Hi),this.curveType===`centripetal`||this.curveType===`chordal`){let e=this.curveType===`chordal`?.5:.25,t=c.distanceToSquared(u)**+e,n=u.distanceToSquared(d)**+e,r=d.distanceToSquared(l)**+e;n<1e-4&&(n=1),t<1e-4&&(t=n),r<1e-4&&(r=n),Wi.initNonuniformCatmullRom(c.x,u.x,d.x,l.x,t,n,r),Gi.initNonuniformCatmullRom(c.y,u.y,d.y,l.y,t,n,r),Ki.initNonuniformCatmullRom(c.z,u.z,d.z,l.z,t,n,r)}else this.curveType===`catmullrom`&&(Wi.initCatmullRom(c.x,u.x,d.x,l.x,this.tension),Gi.initCatmullRom(c.y,u.y,d.y,l.y,this.tension),Ki.initCatmullRom(c.z,u.z,d.z,l.z,this.tension));return n.set(Wi.calc(s),Gi.calc(s),Ki.calc(s)),n}copy(e){super.copy(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let n=e.points[t];this.points.push(n.clone())}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,n=this.points.length;t<n;t++){let n=this.points[t];e.points.push(n.toArray())}return e.closed=this.closed,e.curveType=this.curveType,e.tension=this.tension,e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let n=e.points[t];this.points.push(new G().fromArray(n))}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}};function Ji(e,t,n,r,i){let a=(r-t)*.5,o=(i-n)*.5,s=e*e,c=e*s;return(2*n-2*r+a+o)*c+(-3*n+3*r-2*a-o)*s+a*e+n}function Yi(e,t){let n=1-e;return n*n*t}function Xi(e,t){return 2*(1-e)*e*t}function Zi(e,t){return e*e*t}function Qi(e,t,n,r){return Yi(e,t)+Xi(e,n)+Zi(e,r)}function $i(e,t){let n=1-e;return n*n*n*t}function ea(e,t){let n=1-e;return 3*n*n*e*t}function ta(e,t){return 3*(1-e)*e*e*t}function na(e,t){return e*e*e*t}function ra(e,t,n,r,i){return $i(e,t)+ea(e,n)+ta(e,r)+na(e,i)}var ia=class extends Ri{constructor(e=new W,t=new W,n=new W,r=new W){super(),this.isCubicBezierCurve=!0,this.type=`CubicBezierCurve`,this.v0=e,this.v1=t,this.v2=n,this.v3=r}getPoint(e,t=new W){let n=t,r=this.v0,i=this.v1,a=this.v2,o=this.v3;return n.set(ra(e,r.x,i.x,a.x,o.x),ra(e,r.y,i.y,a.y,o.y)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},aa=class extends Ri{constructor(e=new G,t=new G,n=new G,r=new G){super(),this.isCubicBezierCurve3=!0,this.type=`CubicBezierCurve3`,this.v0=e,this.v1=t,this.v2=n,this.v3=r}getPoint(e,t=new G){let n=t,r=this.v0,i=this.v1,a=this.v2,o=this.v3;return n.set(ra(e,r.x,i.x,a.x,o.x),ra(e,r.y,i.y,a.y,o.y),ra(e,r.z,i.z,a.z,o.z)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},oa=class extends Ri{constructor(e=new W,t=new W){super(),this.isLineCurve=!0,this.type=`LineCurve`,this.v1=e,this.v2=t}getPoint(e,t=new W){let n=t;return e===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(e).add(this.v1)),n}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new W){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},sa=class extends Ri{constructor(e=new G,t=new G){super(),this.isLineCurve3=!0,this.type=`LineCurve3`,this.v1=e,this.v2=t}getPoint(e,t=new G){let n=t;return e===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(e).add(this.v1)),n}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new G){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},ca=class extends Ri{constructor(e=new W,t=new W,n=new W){super(),this.isQuadraticBezierCurve=!0,this.type=`QuadraticBezierCurve`,this.v0=e,this.v1=t,this.v2=n}getPoint(e,t=new W){let n=t,r=this.v0,i=this.v1,a=this.v2;return n.set(Qi(e,r.x,i.x,a.x),Qi(e,r.y,i.y,a.y)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},la=class extends Ri{constructor(e=new G,t=new G,n=new G){super(),this.isQuadraticBezierCurve3=!0,this.type=`QuadraticBezierCurve3`,this.v0=e,this.v1=t,this.v2=n}getPoint(e,t=new G){let n=t,r=this.v0,i=this.v1,a=this.v2;return n.set(Qi(e,r.x,i.x,a.x),Qi(e,r.y,i.y,a.y),Qi(e,r.z,i.z,a.z)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},ua=class extends Ri{constructor(e=[]){super(),this.isSplineCurve=!0,this.type=`SplineCurve`,this.points=e}getPoint(e,t=new W){let n=t,r=this.points,i=(r.length-1)*e,a=Math.floor(i),o=i-a,s=r[a===0?a:a-1],c=r[a],l=r[a>r.length-2?r.length-1:a+1],u=r[a>r.length-3?r.length-1:a+2];return n.set(Ji(o,s.x,c.x,l.x,u.x),Ji(o,s.y,c.y,l.y,u.y)),n}copy(e){super.copy(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let n=e.points[t];this.points.push(n.clone())}return this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,n=this.points.length;t<n;t++){let n=this.points[t];e.points.push(n.toArray())}return e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let n=e.points[t];this.points.push(new W().fromArray(n))}return this}},da=Object.freeze({__proto__:null,ArcCurve:Bi,CatmullRomCurve3:qi,CubicBezierCurve:ia,CubicBezierCurve3:aa,EllipseCurve:zi,LineCurve:oa,LineCurve3:sa,QuadraticBezierCurve:ca,QuadraticBezierCurve3:la,SplineCurve:ua}),fa=class extends Ri{constructor(){super(),this.type=`CurvePath`,this.curves=[],this.autoClose=!1,this.cacheLengths=null}add(e){this.curves.push(e)}closePath(){let e=this.curves[0].getPoint(0),t=this.curves[this.curves.length-1].getPoint(1);if(!e.equals(t)){let n=e.isVector2===!0?`LineCurve`:`LineCurve3`;this.curves.push(new da[n](t,e))}return this}getPoint(e,t){let n=e*this.getLength(),r=this.getCurveLengths(),i=0;for(;i<r.length;){if(r[i]>=n){let e=r[i]-n,a=this.curves[i],o=a.getLength(),s=o===0?0:1-e/o;return a.getPointAt(s,t)}i++}return null}getLength(){let e=this.getCurveLengths();return e[e.length-1]}updateArcLengths(){this.needsUpdate=!0,this.cacheLengths=null,this.getCurveLengths()}getCurveLengths(){if(this.cacheLengths&&this.cacheLengths.length===this.curves.length)return this.cacheLengths;let e=[],t=0;for(let n=0,r=this.curves.length;n<r;n++)t+=this.curves[n].getLength(),e.push(t);return this.cacheLengths=e,e}getSpacedPoints(e=40){let t=[];for(let n=0;n<=e;n++)t.push(this.getPoint(n/e));return this.autoClose&&t.push(t[0]),t}getPoints(e=12){let t=[],n;for(let r=0,i=this.curves;r<i.length;r++){let a=i[r],o=a.isEllipseCurve?e*2:a.isLineCurve||a.isLineCurve3?1:a.isSplineCurve?e*a.points.length:e,s=a.getPoints(o);for(let e=0;e<s.length;e++){let r=s[e];n&&n.equals(r)||(t.push(r),n=r)}}return this.autoClose&&t.length>1&&!t[t.length-1].equals(t[0])&&t.push(t[0]),t}copy(e){super.copy(e),this.curves=[];for(let t=0,n=e.curves.length;t<n;t++){let n=e.curves[t];this.curves.push(n.clone())}return this.autoClose=e.autoClose,this.cacheLengths=null,this}toJSON(){let e=super.toJSON();e.autoClose=this.autoClose,e.curves=[];for(let t=0,n=this.curves.length;t<n;t++){let n=this.curves[t];e.curves.push(n.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.autoClose=e.autoClose,this.curves=[];for(let t=0,n=e.curves.length;t<n;t++){let n=e.curves[t];this.curves.push(new da[n.type]().fromJSON(n))}return this.cacheLengths=null,this}},pa=class extends fa{constructor(e){super(),this.type=`Path`,this.currentPoint=new W,e&&this.setFromPoints(e)}setFromPoints(e){this.moveTo(e[0].x,e[0].y);for(let t=1,n=e.length;t<n;t++)this.lineTo(e[t].x,e[t].y);return this}moveTo(e,t){return this.currentPoint.set(e,t),this}lineTo(e,t){let n=new oa(this.currentPoint.clone(),new W(e,t));return this.curves.push(n),this.currentPoint.set(e,t),this}quadraticCurveTo(e,t,n,r){let i=new ca(this.currentPoint.clone(),new W(e,t),new W(n,r));return this.curves.push(i),this.currentPoint.set(n,r),this}bezierCurveTo(e,t,n,r,i,a){let o=new ia(this.currentPoint.clone(),new W(e,t),new W(n,r),new W(i,a));return this.curves.push(o),this.currentPoint.set(i,a),this}splineThru(e){let t=new ua([this.currentPoint.clone()].concat(e));return this.curves.push(t),this.currentPoint.copy(e[e.length-1]),this}arc(e,t,n,r,i,a){let o=this.currentPoint.x,s=this.currentPoint.y;return this.absarc(e+o,t+s,n,r,i,a),this}absarc(e,t,n,r,i,a){return this.absellipse(e,t,n,n,r,i,a),this}ellipse(e,t,n,r,i,a,o,s){let c=this.currentPoint.x,l=this.currentPoint.y;return this.absellipse(e+c,t+l,n,r,i,a,o,s),this}absellipse(e,t,n,r,i,a,o,s){let c=new zi(e,t,n,r,i,a,o,s);if(this.curves.length>0){let e=c.getPoint(0);e.equals(this.currentPoint)||this.lineTo(e.x,e.y)}this.curves.push(c);let l=c.getPoint(1);return this.currentPoint.copy(l),this}copy(e){return super.copy(e),this.currentPoint.copy(e.currentPoint),this}toJSON(){let e=super.toJSON();return e.currentPoint=this.currentPoint.toArray(),e}fromJSON(e){return super.fromJSON(e),this.currentPoint.fromArray(e.currentPoint),this}},ma=class extends pa{constructor(e){super(e),this.uuid=ht(),this.type=`Shape`,this.holes=[]}getPointsHoles(e){let t=[];for(let n=0,r=this.holes.length;n<r;n++)t[n]=this.holes[n].getPoints(e);return t}extractPoints(e){return{shape:this.getPoints(e),holes:this.getPointsHoles(e)}}copy(e){super.copy(e),this.holes=[];for(let t=0,n=e.holes.length;t<n;t++){let n=e.holes[t];this.holes.push(n.clone())}return this}toJSON(){let e=super.toJSON();e.uuid=this.uuid,e.holes=[];for(let t=0,n=this.holes.length;t<n;t++){let n=this.holes[t];e.holes.push(n.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.uuid=e.uuid,this.holes=[];for(let t=0,n=e.holes.length;t<n;t++){let n=e.holes[t];this.holes.push(new pa().fromJSON(n))}return this}};function ha(e,t,n=2){let r=t&&t.length,i=r?t[0]*n:e.length,a=ga(e,0,i,n,!0),o=[];if(!a||a.next===a.prev)return o;let s,c,l;if(r&&(a=Ca(e,t,a,n)),e.length>80*n){s=e[0],c=e[1];let t=s,r=c;for(let a=n;a<i;a+=n){let n=e[a],i=e[a+1];n<s&&(s=n),i<c&&(c=i),n>t&&(t=n),i>r&&(r=i)}l=Math.max(t-s,r-c),l=l===0?0:32767/l}return va(a,o,n,s,c,l,0),o}function ga(e,t,n,r,i){let a;if(i===qa(e,t,n,r)>0)for(let i=t;i<n;i+=r)a=Wa(i/r|0,e[i],e[i+1],a);else for(let i=n-r;i>=t;i-=r)a=Wa(i/r|0,e[i],e[i+1],a);return a&&Ia(a,a.next)&&(Ga(a),a=a.next),a}function _a(e,t){if(!e)return e;t||(t=e);let n=e,r;do if(r=!1,!n.steiner&&(Ia(n,n.next)||Fa(n.prev,n,n.next)===0)){if(Ga(n),n=t=n.prev,n===n.next)break;r=!0}else n=n.next;while(r||n!==t);return t}function va(e,t,n,r,i,a,o){if(!e)return;!o&&a&&Oa(e,r,i,a);let s=e;for(;e.prev!==e.next;){let c=e.prev,l=e.next;if(a?ba(e,r,i,a):ya(e))t.push(c.i,e.i,l.i),Ga(e),e=l.next,s=l.next;else if(e=l,e===s){o?o===1?(e=xa(_a(e),t),va(e,t,n,r,i,a,2)):o===2&&Sa(e,t,n,r,i,a):va(_a(e),t,n,r,i,a,1);break}}}function ya(e){let t=e.prev,n=e,r=e.next;if(Fa(t,n,r)>=0)return!1;let i=t.x,a=n.x,o=r.x,s=t.y,c=n.y,l=r.y,u=Math.min(i,a,o),d=Math.min(s,c,l),f=Math.max(i,a,o),p=Math.max(s,c,l),m=r.next;for(;m!==t;){if(m.x>=u&&m.x<=f&&m.y>=d&&m.y<=p&&Na(i,s,a,c,o,l,m.x,m.y)&&Fa(m.prev,m,m.next)>=0)return!1;m=m.next}return!0}function ba(e,t,n,r){let i=e.prev,a=e,o=e.next;if(Fa(i,a,o)>=0)return!1;let s=i.x,c=a.x,l=o.x,u=i.y,d=a.y,f=o.y,p=Math.min(s,c,l),m=Math.min(u,d,f),h=Math.max(s,c,l),g=Math.max(u,d,f),_=Aa(p,m,t,n,r),v=Aa(h,g,t,n,r),y=e.prevZ,b=e.nextZ;for(;y&&y.z>=_&&b&&b.z<=v;){if(y.x>=p&&y.x<=h&&y.y>=m&&y.y<=g&&y!==i&&y!==o&&Na(s,u,c,d,l,f,y.x,y.y)&&Fa(y.prev,y,y.next)>=0||(y=y.prevZ,b.x>=p&&b.x<=h&&b.y>=m&&b.y<=g&&b!==i&&b!==o&&Na(s,u,c,d,l,f,b.x,b.y)&&Fa(b.prev,b,b.next)>=0))return!1;b=b.nextZ}for(;y&&y.z>=_;){if(y.x>=p&&y.x<=h&&y.y>=m&&y.y<=g&&y!==i&&y!==o&&Na(s,u,c,d,l,f,y.x,y.y)&&Fa(y.prev,y,y.next)>=0)return!1;y=y.prevZ}for(;b&&b.z<=v;){if(b.x>=p&&b.x<=h&&b.y>=m&&b.y<=g&&b!==i&&b!==o&&Na(s,u,c,d,l,f,b.x,b.y)&&Fa(b.prev,b,b.next)>=0)return!1;b=b.nextZ}return!0}function xa(e,t){let n=e;do{let r=n.prev,i=n.next.next;!Ia(r,i)&&La(r,n,n.next,i)&&Va(r,i)&&Va(i,r)&&(t.push(r.i,n.i,i.i),Ga(n),Ga(n.next),n=e=i),n=n.next}while(n!==e);return _a(n)}function Sa(e,t,n,r,i,a){let o=e;do{let e=o.next.next;for(;e!==o.prev;){if(o.i!==e.i&&Pa(o,e)){let s=Ua(o,e);o=_a(o,o.next),s=_a(s,s.next),va(o,t,n,r,i,a,0),va(s,t,n,r,i,a,0);return}e=e.next}o=o.next}while(o!==e)}function Ca(e,t,n,r){let i=[];for(let n=0,a=t.length;n<a;n++){let o=ga(e,t[n]*r,n<a-1?t[n+1]*r:e.length,r,!1);o===o.next&&(o.steiner=!0),i.push(ja(o))}i.sort(wa);for(let e=0;e<i.length;e++)n=Ta(i[e],n);return n}function wa(e,t){let n=e.x-t.x;return n===0&&(n=e.y-t.y,n===0&&(n=(e.next.y-e.y)/(e.next.x-e.x)-(t.next.y-t.y)/(t.next.x-t.x))),n}function Ta(e,t){let n=Ea(e,t);if(!n)return t;let r=Ua(n,e);return _a(r,r.next),_a(n,n.next)}function Ea(e,t){let n=t,r=e.x,i=e.y,a=-1/0,o;if(Ia(e,n))return n;do{if(Ia(e,n.next))return n.next;if(i<=n.y&&i>=n.next.y&&n.next.y!==n.y){let e=n.x+(i-n.y)*(n.next.x-n.x)/(n.next.y-n.y);if(e<=r&&e>a&&(a=e,o=n.x<n.next.x?n:n.next,e===r))return o}n=n.next}while(n!==t);if(!o)return null;let s=o,c=o.x,l=o.y,u=1/0;n=o;do{if(r>=n.x&&n.x>=c&&r!==n.x&&Ma(i<l?r:a,i,c,l,i<l?a:r,i,n.x,n.y)){let t=Math.abs(i-n.y)/(r-n.x);Va(n,e)&&(t<u||t===u&&(n.x>o.x||n.x===o.x&&Da(o,n)))&&(o=n,u=t)}n=n.next}while(n!==s);return o}function Da(e,t){return Fa(e.prev,e,t.prev)<0&&Fa(t.next,e,e.next)<0}function Oa(e,t,n,r){let i=e;do i.z===0&&(i.z=Aa(i.x,i.y,t,n,r)),i.prevZ=i.prev,i.nextZ=i.next,i=i.next;while(i!==e);i.prevZ.nextZ=null,i.prevZ=null,ka(i)}function ka(e){let t,n=1;do{let r=e,i;e=null;let a=null;for(t=0;r;){t++;let o=r,s=0;for(let e=0;e<n&&(s++,o=o.nextZ,o);e++);let c=n;for(;s>0||c>0&&o;)s!==0&&(c===0||!o||r.z<=o.z)?(i=r,r=r.nextZ,s--):(i=o,o=o.nextZ,c--),a?a.nextZ=i:e=i,i.prevZ=a,a=i;r=o}a.nextZ=null,n*=2}while(t>1);return e}function Aa(e,t,n,r,i){return e=(e-n)*i|0,t=(t-r)*i|0,e=(e|e<<8)&0xff00ff,e=(e|e<<4)&0xf0f0f0f,e=(e|e<<2)&858993459,e=(e|e<<1)&0x55555555,t=(t|t<<8)&0xff00ff,t=(t|t<<4)&0xf0f0f0f,t=(t|t<<2)&858993459,t=(t|t<<1)&0x55555555,e|t<<1}function ja(e){let t=e,n=e;do(t.x<n.x||t.x===n.x&&t.y<n.y)&&(n=t),t=t.next;while(t!==e);return n}function Ma(e,t,n,r,i,a,o,s){return(i-o)*(t-s)>=(e-o)*(a-s)&&(e-o)*(r-s)>=(n-o)*(t-s)&&(n-o)*(a-s)>=(i-o)*(r-s)}function Na(e,t,n,r,i,a,o,s){return(e!==o||t!==s)&&Ma(e,t,n,r,i,a,o,s)}function Pa(e,t){return e.next.i!==t.i&&e.prev.i!==t.i&&!Ba(e,t)&&(Va(e,t)&&Va(t,e)&&Ha(e,t)&&(Fa(e.prev,e,t.prev)||Fa(e,t.prev,t))||Ia(e,t)&&Fa(e.prev,e,e.next)>0&&Fa(t.prev,t,t.next)>0)}function Fa(e,t,n){return(t.y-e.y)*(n.x-t.x)-(t.x-e.x)*(n.y-t.y)}function Ia(e,t){return e.x===t.x&&e.y===t.y}function La(e,t,n,r){let i=za(Fa(e,t,n)),a=za(Fa(e,t,r)),o=za(Fa(n,r,e)),s=za(Fa(n,r,t));return!!(i!==a&&o!==s||i===0&&Ra(e,n,t)||a===0&&Ra(e,r,t)||o===0&&Ra(n,e,r)||s===0&&Ra(n,t,r))}function Ra(e,t,n){return t.x<=Math.max(e.x,n.x)&&t.x>=Math.min(e.x,n.x)&&t.y<=Math.max(e.y,n.y)&&t.y>=Math.min(e.y,n.y)}function za(e){return e>0?1:e<0?-1:0}function Ba(e,t){let n=e;do{if(n.i!==e.i&&n.next.i!==e.i&&n.i!==t.i&&n.next.i!==t.i&&La(n,n.next,e,t))return!0;n=n.next}while(n!==e);return!1}function Va(e,t){return Fa(e.prev,e,e.next)<0?Fa(e,t,e.next)>=0&&Fa(e,e.prev,t)>=0:Fa(e,t,e.prev)<0||Fa(e,e.next,t)<0}function Ha(e,t){let n=e,r=!1,i=(e.x+t.x)/2,a=(e.y+t.y)/2;do n.y>a!=n.next.y>a&&n.next.y!==n.y&&i<(n.next.x-n.x)*(a-n.y)/(n.next.y-n.y)+n.x&&(r=!r),n=n.next;while(n!==e);return r}function Ua(e,t){let n=Ka(e.i,e.x,e.y),r=Ka(t.i,t.x,t.y),i=e.next,a=t.prev;return e.next=t,t.prev=e,n.next=i,i.prev=n,r.next=n,n.prev=r,a.next=r,r.prev=a,r}function Wa(e,t,n,r){let i=Ka(e,t,n);return r?(i.next=r.next,i.prev=r,r.next.prev=i,r.next=i):(i.prev=i,i.next=i),i}function Ga(e){e.next.prev=e.prev,e.prev.next=e.next,e.prevZ&&(e.prevZ.nextZ=e.nextZ),e.nextZ&&(e.nextZ.prevZ=e.prevZ)}function Ka(e,t,n){return{i:e,x:t,y:n,prev:null,next:null,z:0,prevZ:null,nextZ:null,steiner:!1}}function qa(e,t,n,r){let i=0;for(let a=t,o=n-r;a<n;a+=r)i+=(e[o]-e[a])*(e[a+1]+e[o+1]),o=a;return i}var Ja=class{static triangulate(e,t,n=2){return ha(e,t,n)}},Ya=class e{static area(e){let t=e.length,n=0;for(let r=t-1,i=0;i<t;r=i++)n+=e[r].x*e[i].y-e[i].x*e[r].y;return n*.5}static isClockWise(t){return e.area(t)<0}static triangulateShape(e,t){let n=[],r=[],i=[];Xa(e),Za(n,e);let a=e.length;t.forEach(Xa);for(let e=0;e<t.length;e++)r.push(a),a+=t[e].length,Za(n,t[e]);let o=Ja.triangulate(n,r);for(let e=0;e<o.length;e+=3)i.push(o.slice(e,e+3));return i}};function Xa(e){let t=e.length;t>2&&e[t-1].equals(e[0])&&e.pop()}function Za(e,t){for(let n=0;n<t.length;n++)e.push(t[n].x),e.push(t[n].y)}var Qa=class e extends Tr{constructor(e=new ma([new W(.5,.5),new W(-.5,.5),new W(-.5,-.5),new W(.5,-.5)]),t={}){super(),this.type=`ExtrudeGeometry`,this.parameters={shapes:e,options:t},e=Array.isArray(e)?e:[e];let n=this,r=[],i=[];for(let t=0,n=e.length;t<n;t++)a(e[t]);this.setAttribute(`position`,new pr(r,3)),this.setAttribute(`uv`,new pr(i,2)),this.computeVertexNormals();function a(e){let a=[],o=t.curveSegments===void 0?12:t.curveSegments,s=t.steps===void 0?1:t.steps,c=t.depth===void 0?1:t.depth,l=t.bevelEnabled===void 0||t.bevelEnabled,u=t.bevelThickness===void 0?.2:t.bevelThickness,d=t.bevelSize===void 0?u-.1:t.bevelSize,f=t.bevelOffset===void 0?0:t.bevelOffset,p=t.bevelSegments===void 0?3:t.bevelSegments,m=t.extrudePath,h=t.UVGenerator===void 0?$a:t.UVGenerator,g,_=!1,v,y,b,x;if(m){g=m.getSpacedPoints(s),_=!0,l=!1;let e=m.isCatmullRomCurve3?m.closed:!1;v=m.computeFrenetFrames(s,e),y=new G,b=new G,x=new G}l||(p=0,u=0,d=0,f=0);let S=e.extractPoints(o),C=S.shape,w=S.holes;if(!Ya.isClockWise(C)){C=C.reverse();for(let e=0,t=w.length;e<t;e++){let t=w[e];Ya.isClockWise(t)&&(w[e]=t.reverse())}}function T(e){let t=e[0];for(let n=1;n<=e.length;n++){let r=n%e.length,i=e[r],a=i.x-t.x,o=i.y-t.y,s=a*a+o*o,c=Math.max(Math.abs(i.x),Math.abs(i.y),Math.abs(t.x),Math.abs(t.y));s<=10000000000000001e-36*c*c?(e.splice(r,1),n--):t=i}}T(C),w.forEach(T);let E=w.length,D=C;for(let e=0;e<E;e++){let t=w[e];C=C.concat(t)}function O(e,t,n){return t||st(`ExtrudeGeometry: vec does not exist`),e.clone().addScaledVector(t,n)}let k=C.length;function A(e,t,n){let r,i,a,o=e.x-t.x,s=e.y-t.y,c=n.x-e.x,l=n.y-e.y,u=o*o+s*s,d=o*l-s*c;if(Math.abs(d)>2**-52){let d=Math.sqrt(u),f=Math.sqrt(c*c+l*l),p=t.x-s/d,m=t.y+o/d,h=n.x-l/f,g=n.y+c/f,_=((h-p)*l-(g-m)*c)/(o*l-s*c);r=p+o*_-e.x,i=m+s*_-e.y;let v=r*r+i*i;if(v<=2)return new W(r,i);a=Math.sqrt(v/2)}else{let e=!1;o>2**-52?c>2**-52&&(e=!0):o<-(2**-52)?c<-(2**-52)&&(e=!0):Math.sign(s)===Math.sign(l)&&(e=!0),e?(r=-s,i=o,a=Math.sqrt(u)):(r=o,i=s,a=Math.sqrt(u/2))}return new W(r/a,i/a)}let ee=[];for(let e=0,t=D.length,n=t-1,r=e+1;e<t;e++,n++,r++)n===t&&(n=0),r===t&&(r=0),ee[e]=A(D[e],D[n],D[r]);let te=[],j,ne=ee.concat();for(let e=0,t=E;e<t;e++){let t=w[e];j=[];for(let e=0,n=t.length,r=n-1,i=e+1;e<n;e++,r++,i++)r===n&&(r=0),i===n&&(i=0),j[e]=A(t[e],t[r],t[i]);te.push(j),ne=ne.concat(j)}let M;if(p===0)M=Ya.triangulateShape(D,w);else{let e=[],t=[];for(let n=0;n<p;n++){let r=n/p,i=u*Math.cos(r*Math.PI/2),a=d*Math.sin(r*Math.PI/2)+f;for(let t=0,n=D.length;t<n;t++){let n=O(D[t],ee[t],a);F(n.x,n.y,-i),r===0&&e.push(n)}for(let e=0,n=E;e<n;e++){let n=w[e];j=te[e];let o=[];for(let e=0,t=n.length;e<t;e++){let t=O(n[e],j[e],a);F(t.x,t.y,-i),r===0&&o.push(t)}r===0&&t.push(o)}}M=Ya.triangulateShape(e,t)}let N=M.length,re=d+f;for(let e=0;e<k;e++){let t=l?O(C[e],ne[e],re):C[e];_?(b.copy(v.normals[0]).multiplyScalar(t.x),y.copy(v.binormals[0]).multiplyScalar(t.y),x.copy(g[0]).add(b).add(y),F(x.x,x.y,x.z)):F(t.x,t.y,0)}for(let e=1;e<=s;e++)for(let t=0;t<k;t++){let n=l?O(C[t],ne[t],re):C[t];_?(b.copy(v.normals[e]).multiplyScalar(n.x),y.copy(v.binormals[e]).multiplyScalar(n.y),x.copy(g[e]).add(b).add(y),F(x.x,x.y,x.z)):F(n.x,n.y,c/s*e)}for(let e=p-1;e>=0;e--){let t=e/p,n=u*Math.cos(t*Math.PI/2),r=d*Math.sin(t*Math.PI/2)+f;for(let e=0,t=D.length;e<t;e++){let t=O(D[e],ee[e],r);F(t.x,t.y,c+n)}for(let e=0,t=w.length;e<t;e++){let t=w[e];j=te[e];for(let e=0,i=t.length;e<i;e++){let i=O(t[e],j[e],r);_?F(i.x,i.y+g[s-1].y,g[s-1].x+n):F(i.x,i.y,c+n)}}}ie(),P();function ie(){let e=r.length/3;if(l){let e=0,t=k*e;for(let e=0;e<N;e++){let n=M[e];oe(n[2]+t,n[1]+t,n[0]+t)}e=s+p*2,t=k*e;for(let e=0;e<N;e++){let n=M[e];oe(n[0]+t,n[1]+t,n[2]+t)}}else{for(let e=0;e<N;e++){let t=M[e];oe(t[2],t[1],t[0])}for(let e=0;e<N;e++){let t=M[e];oe(t[0]+k*s,t[1]+k*s,t[2]+k*s)}}n.addGroup(e,r.length/3-e,0)}function P(){let e=r.length/3,t=0;ae(D,t),t+=D.length;for(let e=0,n=w.length;e<n;e++){let n=w[e];ae(n,t),t+=n.length}n.addGroup(e,r.length/3-e,1)}function ae(e,t){let n=e.length;for(;--n>=0;){let r=n,i=n-1;i<0&&(i=e.length-1);for(let e=0,n=s+p*2;e<n;e++){let n=k*e,a=k*(e+1);se(t+r+n,t+i+n,t+i+a,t+r+a)}}}function F(e,t,n){a.push(e),a.push(t),a.push(n)}function oe(e,t,i){I(e),I(t),I(i);let a=r.length/3,o=h.generateTopUV(n,r,a-3,a-2,a-1);ce(o[0]),ce(o[1]),ce(o[2])}function se(e,t,i,a){I(e),I(t),I(a),I(t),I(i),I(a);let o=r.length/3,s=h.generateSideWallUV(n,r,o-6,o-3,o-2,o-1);ce(s[0]),ce(s[1]),ce(s[3]),ce(s[1]),ce(s[2]),ce(s[3])}function I(e){r.push(a[e*3+0]),r.push(a[e*3+1]),r.push(a[e*3+2])}function ce(e){i.push(e.x),i.push(e.y)}}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON();return eo(this.parameters.shapes,this.parameters.options,e)}static fromJSON(t,n){let r=[];for(let e=0,i=t.shapes.length;e<i;e++){let i=n[t.shapes[e]];r.push(i)}let i=t.options.extrudePath;return i!==void 0&&(t.options.extrudePath=new da[i.type]().fromJSON(i)),new e(r,t.options)}},$a={generateTopUV:function(e,t,n,r,i){let a=t[n*3],o=t[n*3+1],s=t[r*3],c=t[r*3+1],l=t[i*3],u=t[i*3+1];return[new W(a,o),new W(s,c),new W(l,u)]},generateSideWallUV:function(e,t,n,r,i,a){let o=t[n*3],s=t[n*3+1],c=t[n*3+2],l=t[r*3],u=t[r*3+1],d=t[r*3+2],f=t[i*3],p=t[i*3+1],m=t[i*3+2],h=t[a*3],g=t[a*3+1],_=t[a*3+2];return Math.abs(s-u)<Math.abs(o-l)?[new W(o,1-c),new W(l,1-d),new W(f,1-m),new W(h,1-_)]:[new W(s,1-c),new W(u,1-d),new W(p,1-m),new W(g,1-_)]}};function eo(e,t,n){if(n.shapes=[],Array.isArray(e))for(let t=0,r=e.length;t<r;t++){let r=e[t];n.shapes.push(r.uuid)}else n.shapes.push(e.uuid);return n.options=Object.assign({},t),t.extrudePath!==void 0&&(n.options.extrudePath=t.extrudePath.toJSON()),n}var to=class e extends Tr{constructor(e=[new W(0,-.5),new W(.5,0),new W(0,.5)],t=12,n=0,r=Math.PI*2){super(),this.type=`LatheGeometry`,this.parameters={points:e,segments:t,phiStart:n,phiLength:r},t=Math.floor(t),r=gt(r,0,Math.PI*2);let i=[],a=[],o=[],s=[],c=[],l=1/t,u=new G,d=new W,f=new G,p=new G,m=new G,h=0,g=0;for(let t=0;t<=e.length-1;t++)switch(t){case 0:h=e[t+1].x-e[t].x,g=e[t+1].y-e[t].y,f.x=+g,f.y=-h,f.z=g*0,m.copy(f),f.normalize(),s.push(f.x,f.y,f.z);break;case e.length-1:m.normalize(),s.push(m.x,m.y,m.z);break;default:h=e[t+1].x-e[t].x,g=e[t+1].y-e[t].y,f.x=+g,f.y=-h,f.z=g*0,p.copy(f),f.x+=m.x,f.y+=m.y,f.z+=m.z,f.normalize(),s.push(f.x,f.y,f.z),m.copy(p)}for(let i=0;i<=t;i++){let f=n+i*l*r,p=Math.sin(f),m=Math.cos(f);for(let n=0;n<=e.length-1;n++){u.x=e[n].x*p,u.y=e[n].y,u.z=e[n].x*m,a.push(u.x,u.y,u.z),d.x=i/t,d.y=n/(e.length-1),o.push(d.x,d.y);let r=s[3*n+0]*p,l=s[3*n+1],f=s[3*n+0]*m;c.push(r,l,f)}}for(let n=0;n<t;n++)for(let t=0;t<e.length-1;t++){let r=t+n*e.length,a=r,o=r+e.length,s=r+e.length+1,c=r+1;i.push(a,o,c),i.push(s,c,o)}this.setIndex(i),this.setAttribute(`position`,new pr(a,3)),this.setAttribute(`uv`,new pr(o,2)),this.setAttribute(`normal`,new pr(c,3))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.points,t.segments,t.phiStart,t.phiLength)}},no=class e extends Tr{constructor(e=1,t=1,n=1,r=1){super(),this.type=`PlaneGeometry`,this.parameters={width:e,height:t,widthSegments:n,heightSegments:r};let i=e/2,a=t/2,o=Math.floor(n),s=Math.floor(r),c=o+1,l=s+1,u=e/o,d=t/s,f=[],p=[],m=[],h=[];for(let e=0;e<l;e++){let t=e*d-a;for(let n=0;n<c;n++){let r=n*u-i;p.push(r,-t,0),m.push(0,0,1),h.push(n/o),h.push(1-e/s)}}for(let e=0;e<s;e++)for(let t=0;t<o;t++){let n=t+c*e,r=t+c*(e+1),i=t+1+c*(e+1),a=t+1+c*e;f.push(n,r,a),f.push(r,i,a)}this.setIndex(f),this.setAttribute(`position`,new pr(p,3)),this.setAttribute(`normal`,new pr(m,3)),this.setAttribute(`uv`,new pr(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.width,t.height,t.widthSegments,t.heightSegments)}},ro=class e extends Tr{constructor(e=1,t=32,n=16,r=0,i=Math.PI*2,a=0,o=Math.PI){super(),this.type=`SphereGeometry`,this.parameters={radius:e,widthSegments:t,heightSegments:n,phiStart:r,phiLength:i,thetaStart:a,thetaLength:o},t=Math.max(3,Math.floor(t)),n=Math.max(2,Math.floor(n));let s=Math.min(a+o,Math.PI),c=0,l=[],u=new G,d=new G,f=[],p=[],m=[],h=[];for(let f=0;f<=n;f++){let g=[],_=f/n,v=a+_*o,y=e*Math.cos(v),b=Math.sqrt(e*e-y*y),x=0;f===0&&a===0?x=.5/t:f===n&&s===Math.PI&&(x=-.5/t);for(let e=0;e<=t;e++){let n=e/t,a=r+n*i;u.x=-b*Math.cos(a),u.y=y,u.z=b*Math.sin(a),p.push(u.x,u.y,u.z),d.copy(u).normalize(),m.push(d.x,d.y,d.z),h.push(n+x,1-_),g.push(c++)}l.push(g)}for(let e=0;e<n;e++)for(let r=0;r<t;r++){let t=l[e][r+1],i=l[e][r],o=l[e+1][r],c=l[e+1][r+1];(e!==0||a>0)&&f.push(t,i,c),(e!==n-1||s<Math.PI)&&f.push(i,o,c)}this.setIndex(f),this.setAttribute(`position`,new pr(p,3)),this.setAttribute(`normal`,new pr(m,3)),this.setAttribute(`uv`,new pr(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.radius,t.widthSegments,t.heightSegments,t.phiStart,t.phiLength,t.thetaStart,t.thetaLength)}},io=class e extends Tr{constructor(e=1,t=.4,n=12,r=48,i=Math.PI*2,a=0,o=Math.PI*2){super(),this.type=`TorusGeometry`,this.parameters={radius:e,tube:t,radialSegments:n,tubularSegments:r,arc:i,thetaStart:a,thetaLength:o},n=Math.floor(n),r=Math.floor(r);let s=[],c=[],l=[],u=[],d=new G,f=new G,p=new G;for(let s=0;s<=n;s++){let m=a+s/n*o;for(let a=0;a<=r;a++){let o=a/r*i;f.x=(e+t*Math.cos(m))*Math.cos(o),f.y=(e+t*Math.cos(m))*Math.sin(o),f.z=t*Math.sin(m),c.push(f.x,f.y,f.z),d.x=e*Math.cos(o),d.y=e*Math.sin(o),p.subVectors(f,d).normalize(),l.push(p.x,p.y,p.z),u.push(a/r),u.push(s/n)}}for(let e=1;e<=n;e++)for(let t=1;t<=r;t++){let n=(r+1)*e+t-1,i=(r+1)*(e-1)+t-1,a=(r+1)*(e-1)+t,o=(r+1)*e+t;s.push(n,i,o),s.push(i,a,o)}this.setIndex(s),this.setAttribute(`position`,new pr(c,3)),this.setAttribute(`normal`,new pr(l,3)),this.setAttribute(`uv`,new pr(u,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.radius,t.tube,t.radialSegments,t.tubularSegments,t.arc,t.thetaStart,t.thetaLength)}},ao=class e extends Tr{constructor(e=new la(new G(-1,-1,0),new G(-1,1,0),new G(1,1,0)),t=64,n=1,r=8,i=!1){super(),this.type=`TubeGeometry`,this.parameters={path:e,tubularSegments:t,radius:n,radialSegments:r,closed:i};let a=e.computeFrenetFrames(t,i);this.tangents=a.tangents,this.normals=a.normals,this.binormals=a.binormals;let o=new G,s=new G,c=new W,l=new G,u=[],d=[],f=[],p=[];m(),this.setIndex(p),this.setAttribute(`position`,new pr(u,3)),this.setAttribute(`normal`,new pr(d,3)),this.setAttribute(`uv`,new pr(f,2));function m(){for(let e=0;e<t;e++)h(e);h(i===!1?t:0),_(),g()}function h(i){l=e.getPointAt(i/t,l);let c=a.normals[i],f=a.binormals[i];for(let e=0;e<=r;e++){let t=e/r*Math.PI*2,i=Math.sin(t),a=-Math.cos(t);s.x=a*c.x+i*f.x,s.y=a*c.y+i*f.y,s.z=a*c.z+i*f.z,s.normalize(),d.push(s.x,s.y,s.z),o.x=l.x+n*s.x,o.y=l.y+n*s.y,o.z=l.z+n*s.z,u.push(o.x,o.y,o.z)}}function g(){for(let e=1;e<=t;e++)for(let t=1;t<=r;t++){let n=(r+1)*(e-1)+(t-1),i=(r+1)*e+(t-1),a=(r+1)*e+t,o=(r+1)*(e-1)+t;p.push(n,i,o),p.push(i,a,o)}}function _(){for(let e=0;e<=t;e++)for(let n=0;n<=r;n++)c.x=e/t,c.y=n/r,f.push(c.x,c.y)}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON();return e.path=this.parameters.path.toJSON(),e}static fromJSON(t){return new e(new da[t.path.type]().fromJSON(t.path),t.tubularSegments,t.radius,t.radialSegments,t.closed)}};function oo(e){let t={};for(let n in e){t[n]={};for(let r in e[n]){let i=e[n][r];if(co(i))i.isRenderTargetTexture?(U(`UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms().`),t[n][r]=null):t[n][r]=i.clone();else if(Array.isArray(i)){if(co(i[0])){let e=[];for(let t=0,n=i.length;t<n;t++)e[t]=i[t].clone();t[n][r]=e}else t[n][r]=i.slice()}else t[n][r]=i}}return t}function so(e){let t={};for(let n=0;n<e.length;n++){let r=oo(e[n]);for(let e in r)t[e]=r[e]}return t}function co(e){return e&&(e.isColor||e.isMatrix3||e.isMatrix4||e.isVector2||e.isVector3||e.isVector4||e.isTexture||e.isQuaternion)}function lo(e){let t=[];for(let n=0;n<e.length;n++)t.push(e[n].clone());return t}function uo(e){let t=e.getRenderTarget();return t===null?e.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:jt.workingColorSpace}var fo={clone:oo,merge:so},po=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,mo=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,ho=class extends jr{constructor(e){super(),this.isShaderMaterial=!0,this.type=`ShaderMaterial`,this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=po,this.fragmentShader=mo,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=oo(e.uniforms),this.uniformsGroups=lo(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this.defaultAttributeValues=Object.assign({},e.defaultAttributeValues),this.index0AttributeName=e.index0AttributeName,this.uniformsNeedUpdate=e.uniformsNeedUpdate,this}toJSON(e){let t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(let n in this.uniforms){let r=this.uniforms[n].value;r&&r.isTexture?t.uniforms[n]={type:`t`,value:r.toJSON(e).uuid}:r&&r.isColor?t.uniforms[n]={type:`c`,value:r.getHex()}:r&&r.isVector2?t.uniforms[n]={type:`v2`,value:r.toArray()}:r&&r.isVector3?t.uniforms[n]={type:`v3`,value:r.toArray()}:r&&r.isVector4?t.uniforms[n]={type:`v4`,value:r.toArray()}:r&&r.isMatrix3?t.uniforms[n]={type:`m3`,value:r.toArray()}:r&&r.isMatrix4?t.uniforms[n]={type:`m4`,value:r.toArray()}:t.uniforms[n]={value:r}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;let n={};for(let e in this.extensions)this.extensions[e]===!0&&(n[e]=!0);return Object.keys(n).length>0&&(t.extensions=n),t}fromJSON(e,t){if(super.fromJSON(e,t),e.uniforms!==void 0)for(let n in e.uniforms){let r=e.uniforms[n];switch(this.uniforms[n]={},r.type){case`t`:this.uniforms[n].value=t[r.value]||null;break;case`c`:this.uniforms[n].value=new K().setHex(r.value);break;case`v2`:this.uniforms[n].value=new W().fromArray(r.value);break;case`v3`:this.uniforms[n].value=new G().fromArray(r.value);break;case`v4`:this.uniforms[n].value=new Ht().fromArray(r.value);break;case`m3`:this.uniforms[n].value=new Et().fromArray(r.value);break;case`m4`:this.uniforms[n].value=new qt().fromArray(r.value);break;default:this.uniforms[n].value=r.value}}if(e.defines!==void 0&&(this.defines=e.defines),e.vertexShader!==void 0&&(this.vertexShader=e.vertexShader),e.fragmentShader!==void 0&&(this.fragmentShader=e.fragmentShader),e.glslVersion!==void 0&&(this.glslVersion=e.glslVersion),e.extensions!==void 0)for(let t in e.extensions)this.extensions[t]=e.extensions[t];return e.lights!==void 0&&(this.lights=e.lights),e.clipping!==void 0&&(this.clipping=e.clipping),this}},go=class extends ho{constructor(e){super(e),this.isRawShaderMaterial=!0,this.type=`RawShaderMaterial`}},_o=class extends jr{constructor(e){super(),this.isMeshStandardMaterial=!0,this.type=`MeshStandardMaterial`,this.defines={STANDARD:``},this.color=new K(0xffffff),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new K(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=0,this.normalScale=new W(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new rn,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:``},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}},vo=class extends _o{constructor(e){super(),this.isMeshPhysicalMaterial=!0,this.defines={STANDARD:``,PHYSICAL:``},this.type=`MeshPhysicalMaterial`,this.anisotropyRotation=0,this.anisotropyMap=null,this.clearcoatMap=null,this.clearcoatRoughness=0,this.clearcoatRoughnessMap=null,this.clearcoatNormalScale=new W(1,1),this.clearcoatNormalMap=null,this.diffuseRoughnessMap=null,this.ior=1.5,Object.defineProperty(this,"reflectivity",{get:function(){return gt(2.5*(this.ior-1)/(this.ior+1),0,1)},set:function(e){this.ior=(1+.4*e)/(1-.4*e)}}),this.iridescenceMap=null,this.iridescenceIOR=1.3,this.iridescenceThicknessMinimum=100,this.iridescenceThicknessMaximum=400,this.iridescenceThicknessMap=null,this.sheenColor=new K(0),this.sheenColorMap=null,this.sheenRoughness=1,this.sheenRoughnessMap=null,this.transmissionMap=null,this.thickness=0,this.thicknessMap=null,this.attenuationDistance=1/0,this.attenuationColor=new K(1,1,1),this.specularIntensity=1,this.specularIntensityMap=null,this.specularColor=new K(1,1,1),this.specularColorMap=null,this._anisotropy=0,this._clearcoat=0,this._diffuseRoughness=0,this._dispersion=0,this._iridescence=0,this._retroreflectivity=0,this._sheen=0,this._transmission=0,this.setValues(e)}get anisotropy(){return this._anisotropy}set anisotropy(e){this._anisotropy>0!=e>0&&this.version++,this._anisotropy=e}get clearcoat(){return this._clearcoat}set clearcoat(e){this._clearcoat>0!=e>0&&this.version++,this._clearcoat=e}get diffuseRoughness(){return this._diffuseRoughness}set diffuseRoughness(e){this._diffuseRoughness>0!=e>0&&this.version++,this._diffuseRoughness=e}get iridescence(){return this._iridescence}set iridescence(e){this._iridescence>0!=e>0&&this.version++,this._iridescence=e}get dispersion(){return this._dispersion}set dispersion(e){this._dispersion>0!=e>0&&this.version++,this._dispersion=e}get retroreflectivity(){return this._retroreflectivity}set retroreflectivity(e){this._retroreflectivity>0!=e>0&&this.version++,this._retroreflectivity=e}get sheen(){return this._sheen}set sheen(e){this._sheen>0!=e>0&&this.version++,this._sheen=e}get transmission(){return this._transmission}set transmission(e){this._transmission>0!=e>0&&this.version++,this._transmission=e}get iridescenceThicknessRange(){return ct(`MeshPhysicalMaterial: The "iridescenceThicknessRange" property has been replaced by "iridescenceThicknessMinimum" and "iridescenceThicknessMaximum".`),[this.iridescenceThicknessMinimum,this.iridescenceThicknessMaximum]}set iridescenceThicknessRange(e){ct(`MeshPhysicalMaterial: The "iridescenceThicknessRange" property has been replaced by "iridescenceThicknessMinimum" and "iridescenceThicknessMaximum".`),this.iridescenceThicknessMinimum=e[0],this.iridescenceThicknessMaximum=e[1]}copy(e){return super.copy(e),this.defines={STANDARD:``,PHYSICAL:``},this.anisotropy=e.anisotropy,this.anisotropyRotation=e.anisotropyRotation,this.anisotropyMap=e.anisotropyMap,this.clearcoat=e.clearcoat,this.clearcoatMap=e.clearcoatMap,this.clearcoatRoughness=e.clearcoatRoughness,this.clearcoatRoughnessMap=e.clearcoatRoughnessMap,this.clearcoatNormalMap=e.clearcoatNormalMap,this.clearcoatNormalScale.copy(e.clearcoatNormalScale),this.diffuseRoughness=e.diffuseRoughness,this.diffuseRoughnessMap=e.diffuseRoughnessMap,this.dispersion=e.dispersion,this.ior=e.ior,this.iridescence=e.iridescence,this.iridescenceMap=e.iridescenceMap,this.iridescenceIOR=e.iridescenceIOR,this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum,this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum,this.iridescenceThicknessMap=e.iridescenceThicknessMap,this.retroreflectivity=e.retroreflectivity,this.sheen=e.sheen,this.sheenColor.copy(e.sheenColor),this.sheenColorMap=e.sheenColorMap,this.sheenRoughness=e.sheenRoughness,this.sheenRoughnessMap=e.sheenRoughnessMap,this.transmission=e.transmission,this.transmissionMap=e.transmissionMap,this.thickness=e.thickness,this.thicknessMap=e.thicknessMap,this.attenuationDistance=e.attenuationDistance,this.attenuationColor.copy(e.attenuationColor),this.specularIntensity=e.specularIntensity,this.specularIntensityMap=e.specularIntensityMap,this.specularColor.copy(e.specularColor),this.specularColorMap=e.specularColorMap,this}},yo=class extends jr{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type=`MeshDepthMaterial`,this.depthPacking=We,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}},bo=class extends jr{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type=`MeshDistanceMaterial`,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}};function xo(e,t){return!e||e.constructor===t?e:typeof t.BYTES_PER_ELEMENT==`number`?new t(e):Array.prototype.slice.call(e)}function So(e){return e!==void 0&&e.inTangents!==void 0&&e.outTangents!==void 0}var Co=class{constructor(e,t,n,r){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=r===void 0?new t.constructor(n):r,this.sampleValues=t,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,n=this._cachedIndex,r=t[n],i=t[n-1];e:{t:{let a;n:{r:if(!(e<r)){for(let a=n+2;;){if(r===void 0){if(e<i)break r;return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===a)break;if(i=r,r=t[++n],e<r)break t}a=t.length;break n}if(!(e>=i)){let o=t[1];e<o&&(n=2,i=o);for(let a=n-2;;){if(i===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===a)break;if(r=i,i=t[--n-1],e>=i)break t}a=n,n=0;break n}break e}for(;n<a;){let r=n+a>>>1;e<t[r]?a=r:n=r+1}if(r=t[n],i=t[n-1],i===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(r===void 0)return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,i,r)}return this.interpolate_(n,i,e,r)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,r=this.valueSize,i=e*r;for(let e=0;e!==r;++e)t[e]=n[i+e];return t}interpolate_(){throw Error(`THREE.Interpolant: Call to abstract method.`)}intervalChanged_(){}},wo=class extends Co{constructor(e,t,n,r){super(e,t,n,r),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:Ve,endingEnd:Ve}}intervalChanged_(e,t,n){let r=this.parameterPositions,i=e-2,a=e+1,o=r[i],s=r[a];if(o===void 0)switch(this.getSettings_().endingStart){case He:i=e,o=2*t-n;break;case Ue:i=r.length-2,o=t+r[i]-r[i+1];break;default:i=e,o=n}if(s===void 0)switch(this.getSettings_().endingEnd){case He:a=e,s=2*n-t;break;case Ue:a=1,s=n+r[1]-r[0];break;default:a=e-1,s=t}let c=(n-t)*.5,l=this.valueSize;this._weightPrev=c/(t-o),this._weightNext=c/(s-n),this._offsetPrev=i*l,this._offsetNext=a*l}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=this._offsetPrev,u=this._offsetNext,d=this._weightPrev,f=this._weightNext,p=(n-t)/(r-t),m=p*p,h=m*p,g=-d*h+2*d*m-d*p,_=(1+d)*h+(-1.5-2*d)*m+(-.5+d)*p+1,v=(-1-f)*h+(1.5+f)*m+.5*p,y=f*h-f*m;for(let e=0;e!==o;++e)i[e]=g*a[l+e]+_*a[c+e]+v*a[s+e]+y*a[u+e];return i}},To=class extends Co{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=(n-t)/(r-t),u=1-l;for(let e=0;e!==o;++e)i[e]=a[c+e]*u+a[s+e]*l;return i}},Eo=class extends Co{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e){return this.copySampleValue_(e-1)}},Do=class extends Co{interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=this.inTangents,u=this.outTangents;if(!l||!u){let e=(n-t)/(r-t),l=1-e;for(let t=0;t!==o;++t)i[t]=a[c+t]*l+a[s+t]*e;return i}let d=o*2,f=e-1;for(let p=0;p!==o;++p){let o=a[c+p],m=a[s+p],h=f*d+p*2,g=u[h],_=u[h+1],v=e*d+p*2,y=l[v],b=l[v+1],x=Ao(n,t,g,y,r);i[p]=Oo(x,o,_,b,m)}return i}};function Oo(e,t,n,r,i){let a=1-e;return a*a*a*t+3*a*a*e*n+3*a*e*e*r+e*e*e*i}function ko(e,t,n,r,i){let a=1-e;return 3*a*a*(n-t)+6*a*e*(r-n)+3*e*e*(i-r)}function Ao(e,t,n,r,i){let a=(e-t)/(i-t);for(let o=0;o<8;o++){let o=Oo(a,t,n,r,i)-e;if(Math.abs(o)<1e-10)break;let s=ko(a,t,n,r,i);if(Math.abs(s)<1e-10)break;a=Math.max(0,Math.min(1,a-o/s))}return a}var jo=class{constructor(e,t,n,r){if(e===void 0)throw Error(`THREE.KeyframeTrack: track name is undefined`);if(t===void 0||t.length===0)throw Error(`THREE.KeyframeTrack: no keyframes in track named `+e);this.name=e,this.times=xo(t,this.TimeBufferType),this.values=xo(n,this.ValueBufferType),this.setInterpolation(r||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,n;if(t.toJSON!==this.toJSON)n=t.toJSON(e);else{n={name:e.name,times:xo(e.times,Array),values:xo(e.values,Array)};let t=e.getInterpolation();t!==e.DefaultInterpolation&&(n.interpolation=t),So(e.settings)&&(n.settings={inTangents:xo(e.settings.inTangents,Array),outTangents:xo(e.settings.outTangents,Array)})}return n.type=e.ValueTypeName,n}InterpolantFactoryMethodDiscrete(e){return new Eo(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new To(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new wo(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodBezier(e){let t=new Do(this.times,this.values,this.getValueSize(),e);return this.settings&&(t.inTangents=this.settings.inTangents,t.outTangents=this.settings.outTangents),t}setInterpolation(e){let t;switch(e){case Le:t=this.InterpolantFactoryMethodDiscrete;break;case Re:t=this.InterpolantFactoryMethodLinear;break;case ze:t=this.InterpolantFactoryMethodSmooth;break;case Be:t=this.InterpolantFactoryMethodBezier}if(t===void 0){let t=`unsupported interpolation for `+this.ValueTypeName+` keyframe track named `+this.name;if(this.createInterpolant===void 0){if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw Error(t)}return U(`KeyframeTrack:`,t),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return Le;case this.InterpolantFactoryMethodLinear:return Re;case this.InterpolantFactoryMethodSmooth:return ze;case this.InterpolantFactoryMethodBezier:return Be}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let n=0,r=t.length;n!==r;++n)t[n]+=e;So(this.settings)&&(Mo(this.settings.inTangents,e),Mo(this.settings.outTangents,e))}return this}scale(e){if(e!==1){let t=this.times;for(let n=0,r=t.length;n!==r;++n)t[n]*=e;So(this.settings)&&(No(this.settings.inTangents,e),No(this.settings.outTangents,e))}return this}trim(e,t){let n=this.times,r=n.length,i=0,a=r-1;for(;i!==r&&n[i]<e;)++i;for(;a!==-1&&n[a]>t;)--a;if(++a,i!==0||a!==r){i>=a&&(a=Math.max(a,1),i=a-1);let e=this.getValueSize();this.times=n.slice(i,a),this.values=this.values.slice(i*e,a*e)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(st(`KeyframeTrack: Invalid value size in track.`,this),e=!1);let n=this.times,r=this.values,i=n.length;i===0&&(st(`KeyframeTrack: Track is empty.`,this),e=!1);let a=null;for(let t=0;t!==i;t++){let r=n[t];if(typeof r==`number`&&isNaN(r)){st(`KeyframeTrack: Time is not a valid number.`,this,t,r),e=!1;break}if(a!==null&&a>r){st(`KeyframeTrack: Out of order keys.`,this,t,r,a),e=!1;break}a=r}if(r!==void 0&&tt(r))for(let t=0,n=r.length;t!==n;++t){let n=r[t];if(isNaN(n)){st(`KeyframeTrack: Value is not a valid number.`,this,t,n),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),n=this.getValueSize(),r=this.getInterpolation()===ze,i=e.length-1,a=1;for(let o=1;o<i;++o){let i=!1,s=e[o];if(s!==e[o+1]&&(o!==1||s!==e[0])){if(r)i=!0;else{let e=o*n,r=e-n,a=e+n;for(let o=0;o!==n;++o){let n=t[e+o];if(n!==t[r+o]||n!==t[a+o]){i=!0;break}}}}if(i){if(o!==a){e[a]=e[o];let r=o*n,i=a*n;for(let e=0;e!==n;++e)t[i+e]=t[r+e]}++a}}if(i>0){e[a]=e[i];for(let e=i*n,r=a*n,o=0;o!==n;++o)t[r+o]=t[e+o];++a}return a===e.length?(this.times=e,this.values=t):(this.times=e.slice(0,a),this.values=t.slice(0,a*n)),this}clone(){let e=this.times.slice(),t=this.values.slice(),n=new this.constructor(this.name,e,t);return n.createInterpolant=this.createInterpolant,So(this.settings)&&(n.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),n}};function Mo(e,t){for(let n=0,r=e.length;n!==r;n+=2)e[n]+=t}function No(e,t){for(let n=0,r=e.length;n!==r;n+=2)e[n]*=t}jo.prototype.ValueTypeName=``,jo.prototype.TimeBufferType=Float32Array,jo.prototype.ValueBufferType=Float32Array,jo.prototype.DefaultInterpolation=Re;var Po=class extends jo{constructor(e,t,n){super(e,t,n)}};Po.prototype.ValueTypeName=`bool`,Po.prototype.ValueBufferType=Array,Po.prototype.DefaultInterpolation=Le,Po.prototype.InterpolantFactoryMethodLinear=void 0,Po.prototype.InterpolantFactoryMethodSmooth=void 0;var Fo=class extends jo{constructor(e,t,n,r){super(e,t,n,r)}};Fo.prototype.ValueTypeName=`color`;var Io=class extends jo{constructor(e,t,n,r){super(e,t,n,r)}};Io.prototype.ValueTypeName=`number`;var Lo=class extends Co{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=(n-t)/(r-t),c=e*o;for(let e=c+o;c!==e;c+=4)Ct.slerpFlat(i,0,a,c-o,a,c,s);return i}},Ro=class extends jo{constructor(e,t,n,r){super(e,t,n,r)}InterpolantFactoryMethodLinear(e){return new Lo(this.times,this.values,this.getValueSize(),e)}};Ro.prototype.ValueTypeName=`quaternion`,Ro.prototype.InterpolantFactoryMethodSmooth=void 0;var zo=class extends jo{constructor(e,t,n){super(e,t,n)}};zo.prototype.ValueTypeName=`string`,zo.prototype.ValueBufferType=Array,zo.prototype.DefaultInterpolation=Le,zo.prototype.InterpolantFactoryMethodLinear=void 0,zo.prototype.InterpolantFactoryMethodSmooth=void 0;var Bo=class extends jo{constructor(e,t,n,r){super(e,t,n,r)}};Bo.prototype.ValueTypeName=`vector`;var Vo=class extends xn{static registerNode(e){this.prototype._lightNode=e}constructor(e,t=1){super(),this.isLight=!0,this.type=`Light`,this.color=new K(e),this.intensity=t}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){let t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,t}},Ho=class extends Vo{constructor(e,t,n){super(e,n),this.isHemisphereLight=!0,this.type=`HemisphereLight`,this.position.copy(xn.DEFAULT_UP),this.updateMatrix(),this.groundColor=new K(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}toJSON(e){let t=super.toJSON(e);return t.object.groundColor=this.groundColor.getHex(),t}},Uo=new qt,Wo=new G,Go=new G,Ko=class{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.biasNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new W(512,512),this.mapType=x,this.map=null,this.mapPass=null,this.matrix=new qt,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new Ti,this._frameExtents=new W(1,1),this._viewportCount=1,this._viewports=[new Ht(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(e){let t=this.camera;Wo.setFromMatrixPosition(e.matrixWorld),t.position.copy(Wo),Go.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(Go),t.updateMatrixWorld(),this._updateMatrix(t,this.matrix,this._frustum)}_updateMatrix(e,t,n,r){Uo.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),n.setFromProjectionMatrix(Uo,e.coordinateSystem,e.reversedDepth);let i=this._frameExtents,a=r?r.z/i.x:1,o=r?r.w/i.y:1,s=r?r.x/i.x:0,c=r?r.y/i.y:0;e.coordinateSystem===2001||e.reversedDepth?t.set(.5*a,0,0,.5*a+s,0,.5*o,0,.5*o+c,0,0,1,0,0,0,0,1):t.set(.5*a,0,0,.5*a+s,0,.5*o,0,.5*o+c,0,0,.5,.5,0,0,0,1),t.multiply(Uo)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.autoUpdate=e.autoUpdate,this.needsUpdate=e.needsUpdate,this.normalBias=e.normalBias,this.blurSamples=e.blurSamples,this.mapSize.copy(e.mapSize),this.mapType=e.mapType,this.biasNode=e.biasNode,this}clone(){return new this.constructor().copy(this)}toJSON(){let e={};return e.intensity=this.intensity,e.bias=this.bias,e.normalBias=this.normalBias,e.radius=this.radius,e.blurSamples=this.blurSamples,e.mapSize=this.mapSize.toArray(),e.mapType=this.mapType,e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}},qo=new G,Jo=new Ct,Yo=new G,Xo=class extends xn{constructor(){super(),this.isCamera=!0,this.type=`Camera`,this.matrixWorldInverse=new qt,this.projectionMatrix=new qt,this.projectionMatrixInverse=new qt,this.coordinateSystem=$e,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorld.decompose(qo,Jo,Yo),Yo.x===1&&Yo.y===1&&Yo.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(qo,Jo,Yo.set(1,1,1)).invert()}updateWorldMatrix(e,t,n=!1){super.updateWorldMatrix(e,t,n),this.matrixWorld.decompose(qo,Jo,Yo),Yo.x===1&&Yo.y===1&&Yo.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(qo,Jo,Yo.set(1,1,1)).invert()}clone(){return new this.constructor().copy(this)}},Zo=new G,Qo=new W,$o=new W,es=class extends Xo{constructor(e=50,t=1,n=.1,r=2e3){super(),this.isPerspectiveCamera=!0,this.type=`PerspectiveCamera`,this.fov=e,this.zoom=1,this.near=n,this.far=r,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){let t=.5*this.getFilmHeight()/e;this.fov=mt*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){let e=Math.tan(pt*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return mt*2*Math.atan(Math.tan(pt*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,n){Zo.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(Zo.x,Zo.y).multiplyScalar(-e/Zo.z),Zo.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(Zo.x,Zo.y).multiplyScalar(-e/Zo.z)}getViewSize(e,t){return this.getViewBounds(e,Qo,$o),t.subVectors($o,Qo)}setViewOffset(e,t,n,r,i,a){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=r,this.view.width=i,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=this.near,t=e*Math.tan(pt*.5*this.fov)/this.zoom,n=2*t,r=this.aspect*n,i=-.5*r,a=this.view;if(this.view!==null&&this.view.enabled){let e=a.fullWidth,o=a.fullHeight;i+=a.offsetX*r/e,t-=a.offsetY*n/o,r*=a.width/e,n*=a.height/o}let o=this.filmOffset;o!==0&&(i+=e*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(i,i+r,t,t-n,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}},ts=class extends Ko{constructor(){super(new es(90,1,.5,500)),this.isPointLightShadow=!0}},ns=class extends Vo{constructor(e,t,n=0,r=2){super(e,t),this.isPointLight=!0,this.type=`PointLight`,this.distance=n,this.decay=r,this.shadow=new ts}get power(){return this.intensity*4*Math.PI}set power(e){this.intensity=e/(4*Math.PI)}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.decay=e.decay,this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.distance=this.distance,t.object.decay=this.decay,t.object.shadow=this.shadow.toJSON(),t}},rs=class extends Xo{constructor(e=-1,t=1,n=1,r=-1,i=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type=`OrthographicCamera`,this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=n,this.bottom=r,this.near=i,this.far=a,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,n,r,i,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=r,this.view.width=i,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,r=(this.top+this.bottom)/2,i=n-e,a=n+e,o=r+t,s=r-t;if(this.view!==null&&this.view.enabled){let e=(this.right-this.left)/this.view.fullWidth/this.zoom,t=(this.top-this.bottom)/this.view.fullHeight/this.zoom;i+=e*this.view.offsetX,a=i+e*this.view.width,o-=t*this.view.offsetY,s=o-t*this.view.height}this.projectionMatrix.makeOrthographic(i,a,o,s,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}},is=class extends Ko{constructor(){super(new rs(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},as=class extends Vo{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type=`DirectionalLight`,this.position.copy(xn.DEFAULT_UP),this.updateMatrix(),this.target=new xn,this.shadow=new is}dispose(){super.dispose(),this.shadow.dispose()}copy(e){return super.copy(e),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.shadow=this.shadow.toJSON(),t.object.target=this.target.uuid,t}},os=class extends Tr{constructor(){super(),this.isInstancedBufferGeometry=!0,this.type=`InstancedBufferGeometry`,this.instanceCount=1/0}copy(e){return super.copy(e),this.instanceCount=e.instanceCount,this}toJSON(){let e=super.toJSON();return e.instanceCount=this.instanceCount,e.isInstancedBufferGeometry=!0,e}},ss=-90,cs=1,ls=class extends xn{constructor(e,t,n){super(),this.type=`CubeCamera`,this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let r=new es(ss,cs,e,t);r.layers=this.layers,this.add(r);let i=new es(ss,cs,e,t);i.layers=this.layers,this.add(i);let a=new es(ss,cs,e,t);a.layers=this.layers,this.add(a);let o=new es(ss,cs,e,t);o.layers=this.layers,this.add(o);let s=new es(ss,cs,e,t);s.layers=this.layers,this.add(s);let c=new es(ss,cs,e,t);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){let e=this.coordinateSystem,t=this.children.concat(),[n,r,i,a,o,s]=t;for(let e of t)this.remove(e);if(e===2e3)n.up.set(0,1,0),n.lookAt(1,0,0),r.up.set(0,1,0),r.lookAt(-1,0,0),i.up.set(0,0,-1),i.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),s.up.set(0,1,0),s.lookAt(0,0,-1);else if(e===2001)n.up.set(0,-1,0),n.lookAt(-1,0,0),r.up.set(0,-1,0),r.lookAt(1,0,0),i.up.set(0,0,1),i.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),s.up.set(0,-1,0),s.lookAt(0,0,-1);else throw Error(`THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: `+e);for(let e of t)this.add(e),e.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:r}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());let[i,a,o,s,c,l]=this.children,u=e.getRenderTarget(),d=e.getActiveCubeFace(),f=e.getActiveMipmapLevel(),p=e.xr.enabled;e.xr.enabled=!1;let m=n.texture.mipmapsAutoUpdate;n.texture.mipmapsAutoUpdate=!1;let h=!1;h=e.isWebGLRenderer===!0?e.state.buffers.depth.getReversed():e.reversedDepthBuffer,e.setRenderTarget(n,0,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,i),e.setRenderTarget(n,1,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,a),e.setRenderTarget(n,2,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,o),e.setRenderTarget(n,3,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,s),e.setRenderTarget(n,4,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,c),n.texture.mipmapsAutoUpdate=m,e.setRenderTarget(n,5,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,l),e.setRenderTarget(u,d,f),e.xr.enabled=p,n.texture.needsPMREMUpdate=!0}},us=class extends es{constructor(e=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=e,this.perCameraFrustumCulled=!1}},ds=`\\[\\]\\.:\\/`,fs=RegExp(`[\\[\\]\\.:\\/]`,`g`),ps=`[^\\[\\]\\.:\\/]`,ms=`[^`+ds.replace(`\\.`,``)+`]`,hs=`((?:WC+[\\/:])*)`.replace(`WC`,ps),gs=`(WCOD+)?`.replace(`WCOD`,ms),_s=`(?:\\.(WC+)(?:\\[(.+)\\])?)?`.replace(`WC`,ps),vs=`\\.(WC+)(?:\\[(.+)\\])?`.replace(`WC`,ps),ys=RegExp(`^`+hs+gs+_s+vs+`$`),bs=[`material`,`materials`,`bones`,`map`],xs=class{constructor(e,t,n){let r=n||Ss.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,r)}getValue(e,t){this.bind();let n=this._targetGroup.nCachedObjects_,r=this._bindings[n];r!==void 0&&r.getValue(e,t)}setValue(e,t){let n=this._bindings;for(let r=this._targetGroup.nCachedObjects_,i=n.length;r!==i;++r)n[r].setValue(e,t)}bind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].bind()}unbind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].unbind()}},Ss=class e{constructor(t,n,r){this.path=n,this.parsedPath=r||e.parseTrackName(n),this.node=e.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,n,r){return t&&t.isAnimationObjectGroup?new e.Composite(t,n,r):new e(t,n,r)}static sanitizeNodeName(e){return e.replace(/\s/g,`_`).replace(fs,``)}static parseTrackName(e){let t=ys.exec(e);if(t===null)throw Error(`THREE.PropertyBinding: Cannot parse trackName: `+e);let n={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},r=n.nodeName&&n.nodeName.lastIndexOf(`.`);if(r!==void 0&&r!==-1){let e=n.nodeName.substring(r+1);bs.indexOf(e)!==-1&&(n.nodeName=n.nodeName.substring(0,r),n.objectName=e)}if(n.propertyName===null||n.propertyName.length===0)throw Error(`THREE.PropertyBinding: can not parse propertyName from trackName: `+e);return n}static findNode(e,t){if(t===void 0||t===``||t===`.`||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let n=e.skeleton.getBoneByName(t);if(n!==void 0)return n}if(e.children){let n=function(e){for(let r=0;r<e.length;r++){let i=e[r];if(i.name===t||i.uuid===t)return i;let a=n(i.children);if(a)return a}return null},r=n(e.children);if(r)return r}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)e[t++]=n[r]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let t=this.node,n=this.parsedPath,r=n.objectName,i=n.propertyName,a=n.propertyIndex;if(t||(t=e.findNode(this.rootNode,n.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){U(`PropertyBinding: No target node found for track: `+this.path+`.`);return}if(r){let e=n.objectIndex;switch(r){case`materials`:if(!t.material){st(`PropertyBinding: Can not bind to material as node does not have a material.`,this);return}if(!t.material.materials){st(`PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.`,this);return}t=t.material.materials;break;case`bones`:if(!t.skeleton){st(`PropertyBinding: Can not bind to bones as node does not have a skeleton.`,this);return}t=t.skeleton.bones;for(let n=0;n<t.length;n++)if(t[n].name===e){e=n;break}break;case`map`:if(`map`in t){t=t.map;break}if(!t.material){st(`PropertyBinding: Can not bind to material as node does not have a material.`,this);return}if(!t.material.map){st(`PropertyBinding: Can not bind to material.map as node.material does not have a map.`,this);return}t=t.material.map;break;default:if(t[r]===void 0){st(`PropertyBinding: Can not bind to objectName of node undefined.`,this);return}t=t[r]}if(e!==void 0){if(t[e]===void 0){st(`PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.`,this,t);return}t=t[e]}}let o=t[i];if(o===void 0){st(`PropertyBinding: Trying to update property for track: `+n.nodeName+`.`+i+` but it wasn't found.`,t);return}let s=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?s=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(s=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(a!==void 0){if(i===`morphTargetInfluences`){if(!t.geometry){st(`PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.`,this);return}if(!t.geometry.morphAttributes){st(`PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.`,this);return}t.morphTargetDictionary[a]!==void 0&&(a=t.morphTargetDictionary[a])}c=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=a}else o.fromArray!==void 0&&o.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(c=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=i;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][s]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};Ss.Composite=xs,Ss.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3},Ss.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2},Ss.prototype.GetterByBindingType=[Ss.prototype._getValue_direct,Ss.prototype._getValue_array,Ss.prototype._getValue_arrayElement,Ss.prototype._getValue_toArray],Ss.prototype.SetterByBindingTypeAndVersioning=[[Ss.prototype._setValue_direct,Ss.prototype._setValue_direct_setNeedsUpdate,Ss.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[Ss.prototype._setValue_array,Ss.prototype._setValue_array_setNeedsUpdate,Ss.prototype._setValue_array_setMatrixWorldNeedsUpdate],[Ss.prototype._setValue_arrayElement,Ss.prototype._setValue_arrayElement_setNeedsUpdate,Ss.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[Ss.prototype._setValue_fromArray,Ss.prototype._setValue_fromArray_setNeedsUpdate,Ss.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]],s=class{constructor(e,t,n,r){this.elements=[1,0,0,1],e!==void 0&&this.set(e,t,n,r)}identity(){return this.set(1,0,0,1),this}fromArray(e,t=0){for(let n=0;n<4;n++)this.elements[n]=e[n+t];return this}set(e,t,n,r){let i=this.elements;return i[0]=e,i[2]=t,i[1]=n,i[3]=r,this}},s.prototype.isMatrix2=!0;function Cs(e,t,n,r){let i=ws(r);switch(n){case ne:return e*t;case P:case ae:return e*t/i.components*i.byteLength;case F:case oe:return e*t*2/i.components*i.byteLength;case M:return e*t*3/i.components*i.byteLength;case N:case se:return e*t*4/i.components*i.byteLength;case I:case ce:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case le:case ue:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case fe:case L:return Math.max(e,16)*Math.max(t,8)/4;case de:case pe:return Math.max(e,8)*Math.max(t,8)/2;case me:case he:case R:case _e:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case ge:case z:case ve:case ye:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case be:return Math.floor((e+4)/5)*Math.floor((t+3)/4)*16;case xe:return Math.floor((e+4)/5)*Math.floor((t+4)/5)*16;case Se:return Math.floor((e+5)/6)*Math.floor((t+4)/5)*16;case Ce:return Math.floor((e+5)/6)*Math.floor((t+5)/6)*16;case B:return Math.floor((e+7)/8)*Math.floor((t+4)/5)*16;case we:return Math.floor((e+7)/8)*Math.floor((t+5)/6)*16;case Te:return Math.floor((e+7)/8)*Math.floor((t+7)/8)*16;case Ee:return Math.floor((e+9)/10)*Math.floor((t+4)/5)*16;case De:return Math.floor((e+9)/10)*Math.floor((t+5)/6)*16;case Oe:return Math.floor((e+9)/10)*Math.floor((t+7)/8)*16;case V:return Math.floor((e+9)/10)*Math.floor((t+9)/10)*16;case ke:return Math.floor((e+11)/12)*Math.floor((t+9)/10)*16;case Ae:return Math.floor((e+11)/12)*Math.floor((t+11)/12)*16;case je:case H:case Me:return Math.ceil(e/4)*Math.ceil(t/4)*16;case Ne:case Pe:return Math.ceil(e/4)*Math.ceil(t/4)*8;case Fe:case Ie:return Math.ceil(e/4)*Math.ceil(t/4)*16}throw Error(`Unable to determine texture byte length for ${n} format.`)}function ws(e){switch(e){case x:case S:return{byteLength:1,components:1};case w:case C:case O:return{byteLength:2,components:1};case k:case A:return{byteLength:2,components:4};case E:case T:case D:return{byteLength:4,components:1};case te:case j:return{byteLength:4,components:3}}throw Error(`THREE.TextureUtils: Unknown texture type ${e}.`)}typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`register`,{detail:{revision:`187`}})),typeof window<`u`&&(window.__THREE__?U(`WARNING: Multiple instances of Three.js being imported.`):window.__THREE__=`187`);function Ts(){let e=null,t=!1,n=null,r=null;function i(t,a){r=e.requestAnimationFrame(i),n(t,a)}return{start:function(){t!==!0&&n!==null&&e!==null&&(r=e.requestAnimationFrame(i),t=!0)},stop:function(){e!==null&&e.cancelAnimationFrame(r),t=!1},setAnimationLoop:function(e){n=e},setContext:function(t){e=t}}}function Es(e){let t=new WeakMap;function n(t,n){let r=t.array,i=t.usage,a=r.byteLength,o=e.createBuffer();e.bindBuffer(n,o),e.bufferData(n,r,i),t.onUploadCallback();let s;if(r instanceof Float32Array)s=e.FLOAT;else if(typeof Float16Array<`u`&&r instanceof Float16Array)s=e.HALF_FLOAT;else if(r instanceof Uint16Array)s=t.isFloat16BufferAttribute?e.HALF_FLOAT:e.UNSIGNED_SHORT;else if(r instanceof Int16Array)s=e.SHORT;else if(r instanceof Uint32Array)s=e.UNSIGNED_INT;else if(r instanceof Int32Array)s=e.INT;else if(r instanceof Int8Array)s=e.BYTE;else if(r instanceof Uint8Array)s=e.UNSIGNED_BYTE;else if(r instanceof Uint8ClampedArray)s=e.UNSIGNED_BYTE;else throw Error(`THREE.WebGLAttributes: Unsupported buffer data format: `+r);return{buffer:o,type:s,bytesPerElement:r.BYTES_PER_ELEMENT,version:t.version,size:a}}function r(t,n,r){let i=n.array,a=n.updateRanges;if(e.bindBuffer(r,t),a.length===0)e.bufferSubData(r,0,i);else{a.sort((e,t)=>e.start-t.start);let t=0;for(let e=1;e<a.length;e++){let n=a[t],r=a[e];r.start<=n.start+n.count+1?n.count=Math.max(n.count,r.start+r.count-n.start):(++t,a[t]=r)}a.length=t+1;for(let t=0,n=a.length;t<n;t++){let n=a[t];e.bufferSubData(r,n.start*i.BYTES_PER_ELEMENT,i,n.start,n.count)}n.clearUpdateRanges()}n.onUploadCallback()}function i(e){return e.isInterleavedBufferAttribute&&(e=e.data),t.get(e)}function a(n){n.isInterleavedBufferAttribute&&(n=n.data);let r=t.get(n);r&&(e.deleteBuffer(r.buffer),t.delete(n))}function o(e,i){if(e.isInterleavedBufferAttribute&&(e=e.data),e.isGLBufferAttribute){let n=t.get(e);(!n||n.version<e.version)&&t.set(e,{buffer:e.buffer,type:e.type,bytesPerElement:e.elementSize,version:e.version});return}let a=t.get(e);if(a===void 0)t.set(e,n(e,i));else if(a.version<e.version){if(a.size!==e.array.byteLength)throw Error(`THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.`);r(a.buffer,e,i),a.version=e.version}}return{get:i,remove:a,update:o}}var Ds={alphahash_fragment:`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,alphahash_pars_fragment:`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,alphamap_fragment:`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,alphamap_pars_fragment:`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,alphatest_fragment:`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,alphatest_pars_fragment:`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,aomap_fragment:`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,aomap_pars_fragment:`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,batching_pars_vertex:`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`,batching_vertex:`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,begin_vertex:`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,beginnormal_vertex:`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,bsdfs:`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,iridescence_fragment:`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,bumpmap_pars_fragment:`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,clipping_planes_fragment:`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,clipping_planes_pars_fragment:`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,clipping_planes_pars_vertex:`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,clipping_planes_vertex:`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,color_fragment:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,color_pars_fragment:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,color_pars_vertex:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,color_vertex:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`,common:`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,defaultnormal_vertex:`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
#endif`,displacementmap_pars_vertex:`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,displacementmap_vertex:`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,emissivemap_fragment:`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,emissivemap_pars_fragment:`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,colorspace_fragment:`gl_FragColor = linearToOutputTexel( gl_FragColor );`,colorspace_pars_fragment:`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,envmap_fragment:`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`,envmap_common_pars_fragment:`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,envmap_pars_fragment:`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,envmap_pars_vertex:`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,envmap_physical_pars_fragment:`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_RETROREFLECTION
		vec3 getIBLRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 retroVec = normalize( mix( viewDir, normal, pow4( roughness ) ) );
				retroVec = transformDirectionByInverseViewMatrix( retroVec, viewMatrix );
				vec4 envMapColor = textureLod( envMap, envMapRotation * retroVec, roughnessToMip( roughness ) );
				return envMapColor.rgb * envMapIntensity;
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
		#ifdef USE_RETROREFLECTION
			vec3 getIBLAnisotropyRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
				#ifdef ENVMAP_TYPE_PMREM
					vec3 bentNormal = cross( bitangent, viewDir );
					bentNormal = normalize( cross( bentNormal, bitangent ) );
					bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
					return getIBLRetroRadiance( viewDir, bentNormal, roughness );
				#else
					return vec3( 0.0 );
				#endif
			}
		#endif
	#endif
#endif`,envmap_vertex:`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,fog_vertex:`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,fog_pars_vertex:`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,fog_fragment:`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,fog_pars_fragment:`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,gradientmap_pars_fragment:`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,lightmap_pars_fragment:`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,lights_lambert_fragment:`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,lights_lambert_pars_fragment:`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,lights_pars_begin:`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_SUN_LIGHTS > 0
	struct SunLight {
		vec3 direction;
		vec3 color;
	};
	uniform SunLight sunLights[ NUM_SUN_LIGHTS ];
	void getSunLightInfo( const in SunLight sunLight, out IncidentLight light ) {
		light.color = sunLight.color;
		light.direction = sunLight.direction;
		light.visible = true;
	}
#endif
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif
#include <lightprobes_pars_fragment>`,lights_toon_fragment:`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,lights_toon_pars_fragment:`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,lights_phong_fragment:`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,lights_phong_pars_fragment:`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,lights_physical_fragment:`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.045 );
material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef USE_DIFFUSE_ROUGHNESS
	float diffuseRoughnessFactor = diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		diffuseRoughnessFactor *= texture2D( diffuseRoughnessMap, vDiffuseRoughnessMapUv ).r;
	#endif
	material.diffuseRoughness = saturate( diffuseRoughnessFactor );
#endif
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.045 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_RETROREFLECTION
	material.retroreflectivity = retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,lights_physical_pars_fragment:`uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	vec2 dfg;
	vec3 multiScatteringCompensation;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float diffuseRoughness;
	#endif
	#ifdef USE_RETROREFLECTION
		float retroreflectivity;
	#endif
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0Dielectric;
		vec3 iridescenceF0Metallic;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
#ifdef USE_DIFFUSE_ROUGHNESS
	const float EON_EPSILON = 1e-7;
	float FON_DirectionalAlbedo( const in float mu, const in float roughness, const in float A ) {
		float muComp = 1.0 - mu;
		float gOverPi = muComp * ( 0.0571085289 + muComp * ( 0.491881867 + muComp * ( - 0.332181442 + muComp * 0.0714429953 ) ) );
		return A * ( 1.0 + roughness * gOverPi );
	}
	vec3 BRDF_EON( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 diffuseColor, const in float roughness ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return BRDF_Lambert( rho );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float s = dot( lightDir, viewDir ) - dotNL * dotNV;
		float sOverT = ( s > 0.0 ) ? s / max( max( dotNL, dotNV ), EON_EPSILON ) : s;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		vec3 singleScatter = rho * RECIPROCAL_PI * A * ( 1.0 + roughness * sOverT );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		float albedoV = FON_DirectionalAlbedo( dotNV, roughness, A );
		float albedoL = FON_DirectionalAlbedo( dotNL, roughness, A );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		vec3 multiScatter = rhoMultiScatter * RECIPROCAL_PI
			* max( EON_EPSILON, 1.0 - albedoV )
			* max( EON_EPSILON, 1.0 - albedoL )
			/ max( EON_EPSILON, 1.0 - averageAlbedo );
		return singleScatter + multiScatter;
	}
	vec3 EON_DirectionalAlbedo( const in vec3 diffuseColor, const in float roughness, const in float dotNV ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return rho;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		float directionalAlbedo = FON_DirectionalAlbedo( dotNV, roughness, A );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		return rho * directionalAlbedo + rhoMultiScatter * ( 1.0 - directionalAlbedo );
	}
#endif
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		return 0.5 / max( gv + gl, EPSILON );
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = max( material.clearcoatRoughness, 0.045 );
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = max( material.roughness, 0.045 );
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float alphaT = max( material.alphaT, alpha );
		float V = V_GGX_SmithCorrelated_Anisotropic( alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = texture2D( dfgLUT, vec2( roughness, dotNV ) ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec2 fab, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec2 fab, const in vec3 specularColor, const in float specularF90, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = texture2D( ltc_1, uvClearcoat );
			vec4 t2Clearcoat = texture2D( ltc_2, uvClearcoat );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
 
 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	#ifdef USE_RETROREFLECTION
		vec3 retroViewDir = reflect( - geometryViewDir, geometryNormal );
		vec3 retroSpecularBRDF = BRDF_GGX( directLight.direction, retroViewDir, geometryNormal, material );
		specularBRDF = mix( specularBRDF, retroSpecularBRDF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;
	vec3 halfDir = normalize( directLight.direction + geometryViewDir );
	float dotVH = saturate( dot( geometryViewDir, halfDir ) );
	vec3 F = F_Schlick( material.specularColor, material.specularF90, dotVH );
	#ifdef USE_RETROREFLECTION
		vec3 retroHalfDir = normalize( directLight.direction + retroViewDir );
		float dotRetroVH = saturate( dot( retroViewDir, retroHalfDir ) );
		vec3 retroF = F_Schlick( material.specularColor, material.specularF90, dotRetroVH );
		F = mix( F, retroF, saturate( material.retroreflectivity ) );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		vec3 diffuseBRDF = BRDF_EON( directLight.direction, geometryViewDir, geometryNormal, material.diffuseColor, material.diffuseRoughness ) * ( 1.0 - material.metalness );
	#else
		vec3 diffuseBRDF = BRDF_Lambert( material.diffuseContribution );
	#endif
	reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScattering, multiScattering );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScattering, multiScattering );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuseAlbedo = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness );
		vec3 diffuse = irradiance * RECIPROCAL_PI * diffuseAlbedo * ( 1.0 - singleScattering - multiScattering );
	#else
		vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering );
	#endif
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		sheenSpecularIndirect += irradiance * material.sheenColor * sheenAlbedo * RECIPROCAL_PI;
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness ) * RECIPROCAL_PI;
 	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( material.dfg, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceF0Metallic, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( material.dfg, material.diffuseColor, material.specularF90, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 totalScatteringDielectric = singleScatteringDielectric + multiScatteringDielectric;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuse = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness ) * ( 1.0 - totalScatteringDielectric );
	#else
		vec3 diffuse = material.diffuseContribution * ( 1.0 - totalScatteringDielectric );
	#endif
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	vec3 indirectSpecular = radiance * singleScattering;
	indirectSpecular += multiScattering * cosineWeightedIrradiance;
	vec3 indirectDiffuse = diffuse * cosineWeightedIrradiance;
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
		indirectDiffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
	reflectedLight.indirectDiffuse += indirectDiffuse;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,lights_fragment_begin:`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		vec3 iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		vec3 iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( iridescenceFresnelDielectric, iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0Dielectric = Schlick_to_F0( iridescenceFresnelDielectric, 1.0, dotNVi );
		material.iridescenceF0Metallic = Schlick_to_F0( iridescenceFresnelMetallic, 1.0, dotNVi );
	}
#endif
#ifdef STANDARD
	float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) );
	material.dfg = texture2D( dfgLUT, vec2( material.roughness, dotNVms ) ).rg;
	#if ( NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 )
		float EssMs = material.dfg.x + material.dfg.y;
		material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / EssMs - 1.0 );
	#endif
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )
	SunLight sunLight;
	#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHTS; i ++ ) {
		sunLight = sunLights[ i ];
		getSunLightInfo( sunLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS )
		sunLightShadow = sunLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_LIGHT_PROBE_GRIDS > 0
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
		int probeGrid = - 1;
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( isInsideLightProbeGrid( probeWorldPos, probeWorldNormal, probesMin[ i ], probesMax[ i ], probesResolution[ i ] ) ) probeGrid = UNROLLED_LOOP_INDEX;
		}
		#pragma unroll_loop_end
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( probeGrid == UNROLLED_LOOP_INDEX ) irradiance += getLightProbeGridIrradiance( probesSH[ i ], probesMin[ i ], probesMax[ i ], probesResolution[ i ], probeWorldPos, probeWorldNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,lights_fragment_maps:`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			iblIrradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 iblRadiance = getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_RETROREFLECTION
		#ifdef USE_ANISOTROPY
			vec3 retroIBLRadiance = getIBLAnisotropyRetroRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
		#else
			vec3 retroIBLRadiance = getIBLRetroRadiance( geometryViewDir, geometryNormal, material.roughness );
		#endif
		iblRadiance = mix( iblRadiance, retroIBLRadiance, saturate( material.retroreflectivity ) );
	#endif
	radiance += iblRadiance;
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,lights_fragment_end:`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,lightprobes_pars_fragment:`#if NUM_LIGHT_PROBE_GRIDS > 0
uniform highp sampler3D probesSH[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMin[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMax[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesResolution[ NUM_LIGHT_PROBE_GRIDS ];
bool isInsideLightProbeGrid( vec3 worldPos, vec3 worldNormal, vec3 probesMin, vec3 probesMax, vec3 probesResolution ) {
	vec3 spacing = ( probesMax - probesMin ) / probesResolution;
	vec3 samplePos = worldPos + worldNormal * spacing * 0.5;
	vec3 margin = spacing * 0.01;
	return all( greaterThanEqual( samplePos, probesMin - margin ) ) && all( lessThanEqual( samplePos, probesMax + margin ) );
}
vec3 getLightProbeGridIrradiance( highp sampler3D probesSH, vec3 probesMin, vec3 probesMax, vec3 probesResolution, vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 probeSpacing = gridRange / res;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.5 / res, 1.0 - 0.5 / res );
	float nz          = res.z;
	float paddedSlices = nz + 2.0;
	float atlasDepth  = 7.0 * paddedSlices;
	float uvZBase     = uvw.z * nz + 1.0;
	vec4 s0 = texture( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ) );
	vec4 s1 = texture( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ) );
	vec4 s2 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s3 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s4 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s5 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s6 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ) );
	vec3 c0 = s0.xyz;
	vec3 c1 = vec3( s0.w, s1.xy );
	vec3 c2 = vec3( s1.zw, s2.x );
	vec3 c3 = s2.yzw;
	vec3 c4 = s3.xyz;
	vec3 c5 = vec3( s3.w, s4.xy );
	vec3 c6 = vec3( s4.zw, s5.x );
	vec3 c7 = s5.yzw;
	vec3 c8 = s6.xyz;
	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;
	vec3 result = c0 * 0.886227;
	result += c1 * 2.0 * 0.511664 * y;
	result += c2 * 2.0 * 0.511664 * z;
	result += c3 * 2.0 * 0.511664 * x;
	result += c4 * 2.0 * 0.429043 * x * y;
	result += c5 * 2.0 * 0.429043 * y * z;
	result += c6 * ( 0.743125 * z * z - 0.247708 );
	result += c7 * 2.0 * 0.429043 * x * z;
	result += c8 * 0.429043 * ( x * x - y * y );
	return max( result, vec3( 0.0 ) );
}
#endif`,logdepthbuf_fragment:`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,logdepthbuf_pars_fragment:`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,logdepthbuf_pars_vertex:`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,logdepthbuf_vertex:`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,map_fragment:`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,map_pars_fragment:`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,map_particle_fragment:`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,map_particle_pars_fragment:`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,metalnessmap_fragment:`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,metalnessmap_pars_fragment:`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,morphinstance_vertex:`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,morphcolor_vertex:`#if defined( USE_MORPHCOLORS )
	#if defined( USE_COLOR_ALPHA )
		vColor *= morphTargetBaseInfluence;
	#elif defined( USE_COLOR )
		vColor.rgb *= morphTargetBaseInfluence;
	#endif
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor.rgb += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,morphnormal_vertex:`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,morphtarget_pars_vertex:`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,morphtarget_vertex:`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,normal_fragment_begin:`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#ifdef DOUBLE_SIDED
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#ifdef DOUBLE_SIDED
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,normal_fragment_maps:`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#if defined( USE_PACKED_NORMALMAP )
		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
	#endif
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,normal_pars_fragment:`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,normal_pars_vertex:`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,normal_vertex:`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,normalmap_pars_fragment:`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,clearcoat_normal_fragment_begin:`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,clearcoat_normal_fragment_maps:`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,clearcoat_pars_fragment:`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,iridescence_pars_fragment:`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,opaque_fragment:`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,packing:`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`,premultiplied_alpha_fragment:`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,project_vertex:`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,dithering_fragment:`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,dithering_pars_fragment:`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,roughnessmap_fragment:`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,roughnessmap_pars_fragment:`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,shadowmap_pars_fragment:`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		#define SUN_LIGHT_CASCADES 2
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#else
			uniform sampler2D sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#endif
		uniform mat4 sunShadowMatrix[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		uniform vec4 sunShadowCascade[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
		struct SunLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SunLightShadow sunLightShadows[ NUM_SUN_LIGHT_SHADOWS ];
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				vec2 radius = shadowRadius * texelSize;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = texture2D( shadowMap, shadowCoord.xy ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = texture2D( shadowMap, shadowCoord.xy ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_SUN_LIGHT_SHADOWS > 0
		float getSunShadow(
			#if defined( SHADOWMAP_TYPE_PCF )
				sampler2DShadow shadowMap,
			#else
				sampler2D shadowMap,
			#endif
			SunLightShadow sunLightShadow,
			int shadowIndex
		) {
			vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );
			float viewDepth = vSunShadowWorldPosition.w;
			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES;
			float shadow = 1.0;
			for ( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- ) {
				vec4 cascade = sunShadowCascade[ cascadeOffset + i ];
				if ( viewDepth >= cascade.x && viewDepth < cascade.y ) {
					float cascadeShadow = getShadow(
						shadowMap,
						sunLightShadow.shadowMapSize,
						sunLightShadow.shadowIntensity,
						sunLightShadow.shadowBias,
						sunLightShadow.shadowRadius,
						sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition
					);
					shadow = mix( cascadeShadow, shadow, smoothstep( cascade.z, cascade.y, viewDepth ) );
				}
			}
			return shadow;
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float lightDistance = length( lightToPosition );
			float depthRange = shadowCameraFar - shadowCameraNear;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float depthA = - shadowCameraNear / depthRange - shadowBias;
				float depthB = shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#else
				float depthA = shadowCameraFar / depthRange + shadowBias;
				float depthB = - shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			shadow = 0.0;
			for ( int i = 0; i < 5; i ++ ) {
				vec2 offset = vogelDiskSample( i, 5, phi );
				vec3 direction = bd3D + ( tangent * offset.x + bitangent * offset.y ) * texelSize;
				vec3 absDirection = abs( direction );
				float dp = depthA + depthB / max( max( absDirection.x, absDirection.y ), absDirection.z );
				shadow += texture( shadowMap, vec4( direction, dp ) );
			}
			shadow *= 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureCube( shadowMap, bd3D ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`,shadowmap_pars_vertex:`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,shadowmap_vertex:`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_SUN_LIGHT_SHADOWS > 0
		vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );
		vSunShadowWorldNormal = shadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,shadowmask_pars_fragment:`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHT_SHADOWS; i ++ ) {
		sunLight = sunLightShadows[ i ];
		shadow *= receiveShadow ? getSunShadow( sunShadowMap[ i ], sunLight, UNROLLED_LOOP_INDEX ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,skinbase_vertex:`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,skinning_pars_vertex:`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,skinning_vertex:`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,skinnormal_vertex:`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,specularmap_fragment:`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,specularmap_pars_fragment:`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,tonemapping_fragment:`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,tonemapping_pars_fragment:`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,transmission_fragment:`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,transmission_pars_fragment:`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,uv_pars_fragment:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,uv_pars_vertex:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	uniform mat3 diffuseRoughnessMapTransform;
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,uv_vertex:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	vDiffuseRoughnessMapUv = ( diffuseRoughnessMapTransform * vec3( DIFFUSE_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,worldpos_vertex:`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,background_vert:`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,background_frag:`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,backgroundCube_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,backgroundCube_frag:`uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <envmap_common_pars_fragment>
void main() {
	#ifdef ENVMAP_TYPE_PMREM
		vec4 texColor = textureLod( envMap, backgroundRotation * vWorldDirection, roughnessToMip( backgroundBlurriness ) );
	#else
		vec4 texColor = textureCube( envMap, backgroundRotation * vWorldDirection );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,cube_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,cube_frag:`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,depth_vert:`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,depth_frag:`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,distance_vert:`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,distance_frag:`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`,equirect_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,equirect_frag:`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,linedashed_vert:`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,linedashed_frag:`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,meshbasic_vert:`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,meshbasic_frag:`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshlambert_vert:`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshlambert_frag:`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshmatcap_vert:`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,meshmatcap_frag:`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshnormal_vert:`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,meshnormal_frag:`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,meshphong_vert:`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshphong_frag:`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshphysical_vert:`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,meshphysical_frag:`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DIFFUSE_ROUGHNESS
	uniform float diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		uniform sampler2D diffuseRoughnessMap;
	#endif
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_RETROREFLECTION
	uniform float retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
 	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshtoon_vert:`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshtoon_frag:`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,points_vert:`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,points_frag:`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,shadow_vert:`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,shadow_frag:`uniform vec3 color;
uniform float opacity;
#include <common>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,sprite_vert:`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,sprite_frag:`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`},q={common:{diffuse:{value:new K(0xffffff)},opacity:{value:1},map:{value:null},mapTransform:{value:new Et},alphaMap:{value:null},alphaMapTransform:{value:new Et},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Et}},envmap:{envMap:{value:null},envMapRotation:{value:new Et},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Et}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Et}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Et},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Et},normalScale:{value:new W(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Et},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Et}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Et}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Et}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new K(0xffffff)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new K(0xffffff)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Et},alphaTest:{value:0},uvTransform:{value:new Et}},sprite:{diffuse:{value:new K(0xffffff)},opacity:{value:1},center:{value:new W(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Et},alphaMap:{value:null},alphaMapTransform:{value:new Et},alphaTest:{value:0}}},Os={basic:{uniforms:so([q.common,q.specularmap,q.envmap,q.aomap,q.lightmap,q.fog]),vertexShader:Ds.meshbasic_vert,fragmentShader:Ds.meshbasic_frag},lambert:{uniforms:so([q.common,q.specularmap,q.envmap,q.aomap,q.lightmap,q.emissivemap,q.bumpmap,q.normalmap,q.displacementmap,q.fog,q.lights,{emissive:{value:new K(0)},envMapIntensity:{value:1}}]),vertexShader:Ds.meshlambert_vert,fragmentShader:Ds.meshlambert_frag},phong:{uniforms:so([q.common,q.specularmap,q.envmap,q.aomap,q.lightmap,q.emissivemap,q.bumpmap,q.normalmap,q.displacementmap,q.fog,q.lights,{emissive:{value:new K(0)},specular:{value:new K(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:Ds.meshphong_vert,fragmentShader:Ds.meshphong_frag},standard:{uniforms:so([q.common,q.envmap,q.aomap,q.lightmap,q.emissivemap,q.bumpmap,q.normalmap,q.displacementmap,q.roughnessmap,q.metalnessmap,q.fog,q.lights,{emissive:{value:new K(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:Ds.meshphysical_vert,fragmentShader:Ds.meshphysical_frag},toon:{uniforms:so([q.common,q.aomap,q.lightmap,q.emissivemap,q.bumpmap,q.normalmap,q.displacementmap,q.gradientmap,q.fog,q.lights,{emissive:{value:new K(0)}}]),vertexShader:Ds.meshtoon_vert,fragmentShader:Ds.meshtoon_frag},matcap:{uniforms:so([q.common,q.bumpmap,q.normalmap,q.displacementmap,q.fog,{matcap:{value:null}}]),vertexShader:Ds.meshmatcap_vert,fragmentShader:Ds.meshmatcap_frag},points:{uniforms:so([q.points,q.fog]),vertexShader:Ds.points_vert,fragmentShader:Ds.points_frag},dashed:{uniforms:so([q.common,q.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:Ds.linedashed_vert,fragmentShader:Ds.linedashed_frag},depth:{uniforms:so([q.common,q.displacementmap]),vertexShader:Ds.depth_vert,fragmentShader:Ds.depth_frag},normal:{uniforms:so([q.common,q.bumpmap,q.normalmap,q.displacementmap,{opacity:{value:1}}]),vertexShader:Ds.meshnormal_vert,fragmentShader:Ds.meshnormal_frag},sprite:{uniforms:so([q.sprite,q.fog]),vertexShader:Ds.sprite_vert,fragmentShader:Ds.sprite_frag},background:{uniforms:{uvTransform:{value:new Et},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:Ds.background_vert,fragmentShader:Ds.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Et}},vertexShader:Ds.backgroundCube_vert,fragmentShader:Ds.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:Ds.cube_vert,fragmentShader:Ds.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:Ds.equirect_vert,fragmentShader:Ds.equirect_frag},distance:{uniforms:so([q.common,q.displacementmap,{referencePosition:{value:new G},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:Ds.distance_vert,fragmentShader:Ds.distance_frag},shadow:{uniforms:so([q.lights,q.fog,{color:{value:new K(0)},opacity:{value:1}}]),vertexShader:Ds.shadow_vert,fragmentShader:Ds.shadow_frag}};Os.physical={uniforms:so([Os.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Et},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Et},clearcoatNormalScale:{value:new W(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Et},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new Et},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Et},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Et},sheen:{value:0},sheenColor:{value:new K(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Et},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Et},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Et},transmissionSamplerSize:{value:new W},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Et},attenuationDistance:{value:0},attenuationColor:{value:new K(0)},specularColor:{value:new K(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Et},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Et},anisotropyVector:{value:new W},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Et}}]),vertexShader:Ds.meshphysical_vert,fragmentShader:Ds.meshphysical_frag};var ks={r:0,b:0,g:0},As=new qt,js=new Et;js.set(-1,0,0,0,1,0,0,0,1);function Ms(e,t,n,r,i,a){let o=new K(0),s=i===!0?0:1,c,l,u=null,d=0,f=null;function p(e){let n=e.isScene===!0?e.background:null;if(n&&n.isTexture){let r=e.backgroundBlurriness>0;n=t.get(n,r)}return n}function m(t){let r=!1,i=p(t);i===null?g(o,s):i&&i.isColor&&(g(i,1),r=!0);let c=e.xr.getEnvironmentBlendMode();c===`additive`?n.buffers.color.setClear(0,0,0,1,a):c===`alpha-blend`&&n.buffers.color.setClear(0,0,0,0,a),(e.autoClear||r)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil))}function h(t,n){let i=p(n);i&&i.isCubeTexture?(l===void 0&&(l=new Yr(new Ni(1,1,1),new ho({name:`BackgroundCubeMaterial`,uniforms:oo(Os.backgroundCube.uniforms),vertexShader:Os.backgroundCube.vertexShader,fragmentShader:Os.backgroundCube.fragmentShader,side:1,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute(`normal`),l.geometry.deleteAttribute(`uv`),l.onBeforeRender=function(e,t,n){this.matrixWorld.copyPosition(n.matrixWorld)},Object.defineProperty(l.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),r.update(l)),l.material.uniforms.envMap.value=i,l.material.uniforms.backgroundBlurriness.value=n.backgroundBlurriness,l.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,l.material.uniforms.backgroundRotation.value.setFromMatrix4(As.makeRotationFromEuler(n.backgroundRotation)).transpose(),i.isRenderTargetTexture===!1&&l.material.uniforms.backgroundRotation.value.premultiply(js),l.material.toneMapped=jt.getTransfer(i.colorSpace)!==Je,(u!==i||d!==i.version||f!==e.toneMapping)&&(l.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),l.layers.enableAll(),t.unshift(l,l.geometry,l.material,0,0,null)):i&&i.isTexture&&(c===void 0&&(c=new Yr(new no(2,2),new ho({name:`BackgroundMaterial`,uniforms:oo(Os.background.uniforms),vertexShader:Os.background.vertexShader,fragmentShader:Os.background.fragmentShader,side:0,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute(`normal`),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),r.update(c)),c.material.uniforms.t2D.value=i,c.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,c.material.toneMapped=jt.getTransfer(i.colorSpace)!==Je,i.matrixAutoUpdate===!0&&i.updateMatrix(),c.material.uniforms.uvTransform.value.copy(i.matrix),(u!==i||d!==i.version||f!==e.toneMapping)&&(c.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),c.layers.enableAll(),t.unshift(c,c.geometry,c.material,0,0,null))}function g(t,r){t.getRGB(ks,uo(e)),n.buffers.color.setClear(ks.r,ks.g,ks.b,r,a)}function _(){l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0),c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0)}return{getClearColor:function(){return o},setClearColor:function(e,t=1){o.set(e),s=t,g(o,s)},getClearAlpha:function(){return s},setClearAlpha:function(e){s=e,g(o,s)},render:m,addToRenderList:h,dispose:_}}function Ns(e,t){let n=e.getParameter(e.MAX_VERTEX_ATTRIBS),r={},i=f(null),a=i,o=!1;function s(n,r,i,s,c){let u=!1,f=d(n,s,i,r);a!==f&&(a=f,l(a.object)),u=p(n,s,i,c),u&&m(n,s,i,c),c!==null&&t.update(c,e.ELEMENT_ARRAY_BUFFER),(u||o)&&(o=!1,b(n,r,i,s),c!==null&&e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,t.get(c).buffer))}function c(){return e.createVertexArray()}function l(t){return e.bindVertexArray(t)}function u(t){return e.deleteVertexArray(t)}function d(e,t,n,i){let a=i.wireframe===!0,o=r[t.id];o===void 0&&(o={},r[t.id]=o);let s=e.isInstancedMesh===!0?e.id:0,l=o[s];l===void 0&&(l={},o[s]=l);let u=l[n.id];u===void 0&&(u={},l[n.id]=u);let d=u[a];return d===void 0&&(d=f(c()),u[a]=d),d}function f(e){let t=[],r=[],i=[];for(let e=0;e<n;e++)t[e]=0,r[e]=0,i[e]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:t,enabledAttributes:r,attributeDivisors:i,object:e,attributes:{},index:null}}function p(e,t,n,r){let i=a.attributes,o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=i[t],r=o[t];if(r===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(r=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(r=e.instanceColor)),n===void 0||n.attribute!==r||r&&n.data!==r.data)return!0;s++}return a.attributesNum!==s||a.index!==r}function m(e,t,n,r){let i={},o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=o[t];n===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(n=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(n=e.instanceColor));let r={};r.attribute=n,n&&n.data&&(r.data=n.data),i[t]=r,s++}a.attributes=i,a.attributesNum=s,a.index=r}function h(){let e=a.newAttributes;for(let t=0,n=e.length;t<n;t++)e[t]=0}function g(e){_(e,0)}function _(t,n){let r=a.newAttributes,i=a.enabledAttributes,o=a.attributeDivisors;r[t]=1,i[t]===0&&(e.enableVertexAttribArray(t),i[t]=1),o[t]!==n&&(e.vertexAttribDivisor(t,n),o[t]=n)}function v(){let t=a.newAttributes,n=a.enabledAttributes;for(let r=0,i=n.length;r<i;r++)n[r]!==t[r]&&(e.disableVertexAttribArray(r),n[r]=0)}function y(t,n,r,i,a,o,s){s===!0?e.vertexAttribIPointer(t,n,r,a,o):e.vertexAttribPointer(t,n,r,i,a,o)}function b(n,r,i,a){h();let o=a.attributes,s=i.getAttributes(),c=r.defaultAttributeValues;for(let r in s){let i=s[r];if(i.location>=0){let s=o[r];if(s===void 0&&(r===`instanceMatrix`&&n.instanceMatrix&&(s=n.instanceMatrix),r===`instanceColor`&&n.instanceColor&&(s=n.instanceColor)),s!==void 0){let r=s.normalized,o=s.itemSize,c=t.get(s);if(c===void 0)continue;let l=c.buffer,u=c.type,d=c.bytesPerElement,f=u===e.INT||u===e.UNSIGNED_INT||s.gpuType===1013;if(s.isInterleavedBufferAttribute){let t=s.data,c=t.isInterleavedBuffer===!0?t.stride:t.itemSize,p=s.offset;if(t.isInstancedInterleavedBuffer||t.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)_(i.location+e,t.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=t.meshPerAttribute*t.count)}else for(let e=0;e<i.locationSize;e++)g(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)y(i.location+e,o/i.locationSize,u,r,c*d,(p+o/i.locationSize*e)*d,f)}else{if(s.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)_(i.location+e,s.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=s.meshPerAttribute*s.count)}else for(let e=0;e<i.locationSize;e++)g(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)y(i.location+e,o/i.locationSize,u,r,o*d,o/i.locationSize*e*d,f)}}else if(c!==void 0){let t=c[r];if(t!==void 0)switch(t.length){case 2:e.vertexAttrib2fv(i.location,t);break;case 3:e.vertexAttrib3fv(i.location,t);break;case 4:e.vertexAttrib4fv(i.location,t);break;default:e.vertexAttrib1fv(i.location,t)}}}}v()}function x(){T();for(let e in r){let t=r[e];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)u(t[e].object),delete t[e];delete n[e]}}delete r[e]}}function S(e){if(r[e.id]===void 0)return;let t=r[e.id];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)u(t[e].object),delete t[e];delete n[e]}}delete r[e.id]}function C(e){for(let t in r){let n=r[t];for(let t in n){let r=n[t];if(r[e.id]===void 0)continue;let i=r[e.id];for(let e in i)u(i[e].object),delete i[e];delete r[e.id]}}}function w(e){for(let t in r){let n=r[t],i=e.isInstancedMesh===!0?e.id:0,a=n[i];if(a!==void 0){for(let e in a){let t=a[e];for(let e in t)u(t[e].object),delete t[e];delete a[e]}delete n[i],Object.keys(n).length===0&&delete r[t]}}}function T(){E(),o=!0,a!==i&&(a=i,l(a.object))}function E(){i.geometry=null,i.program=null,i.wireframe=!1}return{setup:s,reset:T,resetDefaultState:E,dispose:x,releaseStatesOfGeometry:S,releaseStatesOfObject:w,releaseStatesOfProgram:C,initAttributes:h,enableAttribute:g,disableUnusedAttributes:v}}function Ps(e,t,n){let r;this.setMode=function(e){r=e},this.render=function(t,i){e.drawArrays(r,t,i),n.update(i,r,1)},this.renderInstances=function(t,i,a){a!==0&&(e.drawArraysInstanced(r,t,i,a),n.update(i,r,a))},this.renderMultiDraw=function(e,i,a){if(a===0)return;t.get(`WEBGL_multi_draw`).multiDrawArraysWEBGL(r,e,0,i,0,a);let o=0;for(let e=0;e<a;e++)o+=i[e];n.update(o,r,1)}}function Fs(e,t,n,r){let i;function a(){if(i!==void 0)return i;if(t.has(`EXT_texture_filter_anisotropic`)===!0){let n=t.get(`EXT_texture_filter_anisotropic`);i=e.getParameter(n.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else i=0;return i}function o(t){return t===1023||r.convert(t)===e.getParameter(e.IMPLEMENTATION_COLOR_READ_FORMAT)}function s(n){let i=n===1016&&(t.has(`EXT_color_buffer_half_float`)||t.has(`EXT_color_buffer_float`));return!(n!==1009&&n!==1015&&!i&&r.convert(n)!==e.getParameter(e.IMPLEMENTATION_COLOR_READ_TYPE))}function c(t){if(t===`highp`){if(e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.HIGH_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.HIGH_FLOAT).precision>0)return`highp`;t=`mediump`}return t===`mediump`&&e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.MEDIUM_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.MEDIUM_FLOAT).precision>0?`mediump`:`lowp`}let l=n.precision===void 0?`highp`:n.precision,u=c(l);u!==l&&(U(`WebGLRenderer:`,l,`not supported, using`,u,`instead.`),l=u);let d=n.reversedDepthBuffer===!0&&t.has(`EXT_clip_control`),f=n.logarithmicDepthBuffer===!0&&d===!1;n.reversedDepthBuffer===!0&&d===!1&&U(`WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer.`),n.logarithmicDepthBuffer===!0&&d===!0&&U(`WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.`);let p=e.getParameter(e.MAX_TEXTURE_IMAGE_UNITS),m=e.getParameter(e.MAX_VERTEX_TEXTURE_IMAGE_UNITS),h=e.getParameter(e.MAX_TEXTURE_SIZE),g=e.getParameter(e.MAX_CUBE_MAP_TEXTURE_SIZE),_=e.getParameter(e.MAX_VERTEX_ATTRIBS),v=e.getParameter(e.MAX_VERTEX_UNIFORM_VECTORS),y=e.getParameter(e.MAX_VARYING_VECTORS),b=e.getParameter(e.MAX_FRAGMENT_UNIFORM_VECTORS),x=e.getParameter(e.MAX_SAMPLES),S=e.getParameter(e.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:a,getMaxPrecision:c,textureFormatReadable:o,textureTypeReadable:s,precision:l,logarithmicDepthBuffer:f,reversedDepthBuffer:d,maxTextures:p,maxVertexTextures:m,maxTextureSize:h,maxCubemapSize:g,maxAttributes:_,maxVertexUniforms:v,maxVaryings:y,maxFragmentUniforms:b,maxSamples:x,samples:S}}function Is(e){let t=this,n=null,r=0,i=!1,a=!1,o=new kr,s=new Et,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(e,t){let n=e.length!==0||t||r!==0||i;return i=t,r=e.length,n},this.beginShadows=function(){a=!0,u(null)},this.endShadows=function(){a=!1},this.setGlobalState=function(e,t){n=u(e,t,0)},this.setState=function(t,o,s){let d=t.clippingPlanes,f=t.clipIntersection,p=t.clipShadows,m=e.get(t);if(!i||d===null||d.length===0||a&&!p)a?u(null):l();else{let e=a?0:r,t=e*4,i=m.clippingState||null;c.value=i,i=u(d,o,t,s);for(let e=0;e!==t;++e)i[e]=n[e];m.clippingState=i,this.numIntersection=f?this.numPlanes:0,this.numPlanes+=e}};function l(){c.value!==n&&(c.value=n,c.needsUpdate=r>0),t.numPlanes=r,t.numIntersection=0}function u(e,n,r,i){let a=e===null?0:e.length,l=null;if(a!==0){if(l=c.value,i!==!0||l===null){let t=r+a*4,i=n.matrixWorldInverse;s.getNormalMatrix(i),(l===null||l.length<t)&&(l=new Float32Array(t));for(let t=0,n=r;t!==a;++t,n+=4)o.copy(e[t]).applyMatrix4(i,s),o.normal.toArray(l,n),l[n+3]=o.constant}c.value=l,c.needsUpdate=!0}return t.numPlanes=a,t.numIntersection=0,l}}var Ls=class extends Wt{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let n={width:e,height:e,depth:1},r=[n,n,n,n,n,n];this.texture=new Oi(r),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},r=new Ni(5,5,5),i=new ho({name:`CubemapFromEquirect`,uniforms:oo(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:1,blending:0});i.uniforms.tEquirect.value=t;let a=new Yr(r,i),o=t.minFilter;return t.minFilter===1008&&(t.minFilter=v),new ls(1,10,this).update(e,a),t.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(e,t=!0,n=!0,r=!0){let i=e.getRenderTarget();for(let i=0;i<6;i++)e.setRenderTarget(this,i),e.clear(t,n,r);e.setRenderTarget(i)}},Rs=256,zs=3,Bs=20,Vs=256,Hs=16,Us=3,Ws=new G,Gs=new K,Ks=class e{constructor(e){this._renderer=e,this._cubeSize=0,this._sourceTarget=null,this._cubeCamera=new ls(1,10,null),this._boxMesh=new Yr(new Ni(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(e,t=0,n=.1,r=100,i={}){let{size:a=256,position:o=Ws}=i,s=this._renderer;this._setSize(a);let c=this._allocateTarget(),l=this._getSourceTarget(!0);t>0&&(l.texture.mipmapsAutoUpdate=!1);let u=s.autoClear,d=s.autoClearColor,f=s.autoClearDepth,p=s.autoClearStencil,m=e.background;s.autoClear=!0,s.autoClearColor=!0,s.autoClearDepth=!0,s.autoClearStencil=!0,m===null&&(e.background=s.getClearColor(Gs));let h=new ls(n,r,l);return h.position.copy(o),h.update(s,e),s.autoClear=u,s.autoClearColor=d,s.autoClearDepth=f,s.autoClearStencil=p,e.background=m,t>0&&(l.texture.mipmapsAutoUpdate=!0,this._blur(c,t)),this._applyPMREM(c),c}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=$s(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Qs(),this._compileMaterial(this._equirectMaterial))}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._boxMesh.geometry.dispose()}static lodToRoughness(e,t){return t>0?1-Math.sqrt(1-e/t):0}_setSize(e){this._cubeSize=Math.max(Rs,yt(e))}_fromTexture(e,t){e.mapping===301||e.mapping===302?this._setSize(e.image.length===0?Rs:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4);let n=t||this._allocateTarget();return this._textureToCubemap(e),this._applyPMREM(n),n}_allocateTarget(){let e=this._cubeSize,t=qs(e,!1,!1),n=Math.log2(e)-zs;for(let r=0;r<=n;r++)t.texture.mipmaps.push({width:e>>r,height:e>>r});return t.texture.name=`PMREM`,t.texture.isPMREMTexture=!0,t}_getSourceTarget(e=!1){let t=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==t||e&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=qs(t,!0,e)),this._sourceTarget}_compileMaterial(e){this._boxMesh.material=e,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}_renderCube(e,t,n){let r=this._boxMesh,i=this._cubeCamera;r.material=n,i.renderTarget=e,i.activeMipmapLevel=t;let a=e.width>>t;e.viewport.set(0,0,a,a),i.update(this._renderer,r),e.viewport.set(0,0,e.width,e.height)}_textureToCubemap(e){let t;e.mapping===301||e.mapping===302?(this._cubemapMaterial===null&&(this._cubemapMaterial=$s()),t=this._cubemapMaterial,t.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=Qs()),t=this._equirectMaterial),t.uniforms.envMap.value=e,this._renderCube(this._getSourceTarget(),0,t)}_applyPMREM(t){this._ggxMaterial===null&&(this._ggxMaterial=Ys(),this._integrationMaterial=Xs());let n=this._cubeSize,r=t.texture.mipmaps.length-1,i=this._ggxMaterial.uniforms;i.envMap.value=this._sourceTarget.texture;let a=this._integrationMaterial.uniforms;a.envMap.value=this._sourceTarget.texture,a.sourceLod.value=Math.log2(n/Hs);for(let o=0;o<=r;o++){let s=e.lodToRoughness(o,r);if(o>r-Us)a.roughness.value=s,this._renderCube(t,o,this._integrationMaterial);else{let e=s>0?Math.log2(n)+.5*Math.log2(6/(Vs*s**4))+.5:0;i.roughness.value=s,i.lodBias.value=e,this._renderCube(t,o,this._ggxMaterial)}}}_blur(e,t){this._blurMaterial===null&&(this._blurMaterial=Zs());let n=this._blurMaterial,r=n.uniforms,i=this._sourceTarget;r.sigma.value=Math.min(t,Math.PI)/Math.SQRT2,r.envMap.value=i.texture,this._renderCube(e,0,n),r.envMap.value=e.texture,this._renderCube(i,0,n)}};function qs(e,t,n){return new Ls(e,{minFilter:b,generateMipmaps:t,type:O,colorSpace:Ke,depthBuffer:n})}function Js(e,t,n){return new ho({name:e,uniforms:t,vertexShader:Ds.cube_vert,fragmentShader:n,side:1,blending:0,depthTest:!1,depthWrite:!1})}function Ys(){return Js(`PMREMGGXConvolution`,{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${Vs}u

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float lodBias;

		#include <common>

		// Van der Corput radical inverse
		float radicalInverse_VdC( uint bits ) {

			bits = ( bits << 16u ) | ( bits >> 16u );
			bits = ( ( bits & 0x55555555u ) << 1u ) | ( ( bits & 0xAAAAAAAAu ) >> 1u );
			bits = ( ( bits & 0x33333333u ) << 2u ) | ( ( bits & 0xCCCCCCCCu ) >> 2u );
			bits = ( ( bits & 0x0F0F0F0Fu ) << 4u ) | ( ( bits & 0xF0F0F0F0u ) >> 4u );
			bits = ( ( bits & 0x00FF00FFu ) << 8u ) | ( ( bits & 0xFF00FF00u ) >> 8u );
			return float( bits ) * 2.3283064365386963e-10; // / 0x100000000

		}

		// Hammersley sequence
		vec2 hammersley( uint i, uint N ) {

			return vec2( float( i ) / float( N ), radicalInverse_VdC( i ) );

		}

		void main() {

			vec3 N = normalize( vWorldDirection );

			// For very low roughness, just sample the environment directly
			if ( roughness < 0.001 ) {

				gl_FragColor = vec4( textureLod( envMap, N, 0.0 ).rgb, 1.0 );
				return;

			}

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			// Tangent space basis for VNDF sampling
			vec3 up = abs( N.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, N ) );
			vec3 bitangent = cross( N, tangent );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			for ( uint i = 0u; i < GGX_SAMPLES; i ++ ) {

				vec2 Xi = hammersley( i, GGX_SAMPLES );

				// With V = N, sample the reflected direction directly.
				float invQ = 1.0 / ( 1.0 - Xi.x + alpha2 * Xi.x );
				float NdotL = ( 1.0 - Xi.x - alpha2 * Xi.x ) * invQ;

				if ( NdotL > 0.0 ) {

					float phi = 2.0 * PI * Xi.y;
					float sinTheta = 2.0 * alpha * sqrt( Xi.x * ( 1.0 - Xi.x ) ) * invQ;
					vec3 L = N * NdotL + ( tangent * cos( phi ) + bitangent * sin( phi ) ) * sinTheta;

					// Match the source mip to the sample's solid angle. The terms
					// independent of the sample are precomputed in lodBias.
					float d = alpha2 * invQ;
					float lod = max( log2( d ) + lodBias, 0.0 );

					// Weight by NdotL for the split-sum approximation
					prefilteredColor += textureLod( envMap, L, lod ).rgb * NdotL;
					totalWeight += NdotL;

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function Xs(){return Js(`PMREMGGXIntegration`,{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:Hs}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float sourceLod;
		uniform int sourceSize;

		void main() {

			vec3 N = normalize( vWorldDirection );

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			float texelSize = 2.0 / float( sourceSize );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			// Pair opposite texels: only the one in N's hemisphere contributes.
			for ( int face = 0; face < 3; face ++ ) {

				for ( int y = 0; y < sourceSize; y ++ ) {

					for ( int x = 0; x < sourceSize; x ++ ) {

						vec2 uv = ( vec2( x, y ) + 0.5 ) * texelSize - 1.0;
						vec3 texelDirection = face == 0 ? vec3( 1.0, uv ) : ( face == 1 ? vec3( uv.x, 1.0, uv.y ) : vec3( uv, 1.0 ) );

						float invDistance = inversesqrt( 1.0 + dot( uv, uv ) );
						float NdotL = dot( N, texelDirection );
						texelDirection *= NdotL < 0.0 ? - 1.0 : 1.0;
						NdotL = abs( NdotL ) * invDistance;

						// With V = N, NdotH squared is ( 1 + NdotL ) / 2. Common factors
						// in the GGX distribution and texel solid angle cancel when normalized.
						float d = 1.0 + alpha2 + ( alpha2 - 1.0 ) * NdotL;
						float weight = NdotL * invDistance * invDistance * invDistance / ( d * d );

						prefilteredColor += textureLod( envMap, texelDirection, sourceLod ).rgb * weight;
						totalWeight += weight;

					}

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function Zs(){return Js(`PMREMSphericalGaussianBlur`,{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${Bs}
		#define GOLDEN_ANGLE 2.39996322973

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float sigma;

		#include <common>

		void main() {

			vec3 outputDirection = normalize( vWorldDirection );

			vec3 up = abs( outputDirection.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, outputDirection ) );
			vec3 bitangent = cross( outputDirection, tangent );

			// Truncate the kernel at three standard deviations or at the antipode.
			float thetaMax = min( 3.0 * sigma, PI );
			float truncation = 1.0 - exp( - 0.5 * thetaMax * thetaMax / ( sigma * sigma ) );

			vec3 accumColor = vec3( 0.0 );
			float accumWeight = 0.0;

			for ( int i = 0; i < SAMPLES; i ++ ) {

				// Stratified inverse-CDF sampling of the Gaussian, placed on a golden-angle spiral.
				float stratum = ( float( i ) + 0.5 ) / float( SAMPLES );
				float theta = sigma * sqrt( - 2.0 * log( 1.0 - stratum * truncation ) );
				float phi = float( i ) * GOLDEN_ANGLE;

				vec3 offset = cos( phi ) * tangent + sin( phi ) * bitangent;
				vec3 sampleDirection = cos( theta ) * outputDirection + sin( theta ) * offset;

				// Correct the planar sample density to solid angle.
				float weight = sin( theta ) / theta;

				accumColor += weight * textureLod( envMap, sampleDirection, 0.0 ).rgb;
				accumWeight += weight;

			}

			gl_FragColor = vec4( accumColor / accumWeight, 1.0 );

		}
	`)}function Qs(){return Js(`PMREMEquirectangularToCubemap`,{envMap:{value:null}},`

		varying vec3 vWorldDirection;

		uniform sampler2D envMap;

		#include <common>

		void main() {

			// Average four subpixel samples to preserve small, bright features.
			vec3 direction = normalize( vWorldDirection );
			vec3 dx = dFdx( direction ) * 0.25;
			vec3 dy = dFdy( direction ) * 0.25;

			vec3 color = textureLod( envMap, equirectUv( normalize( direction - dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction - dx + dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx + dy ) ), 0.0 ).rgb;
			gl_FragColor = vec4( color * 0.25, 1.0 );

		}
	`)}function $s(){return Js(`PMREMCubemapToCubemap`,{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureCube( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) ).rgb, 1.0 );

		}
	`)}function ec(e){let t=new WeakMap,n=new WeakMap,r=null;function i(e,t=!1){return e==null?null:t?o(e):a(e)}function a(n){if(n&&n.isTexture){let r=n.mapping;if(r===303||r===304){if(t.has(n))return s(t.get(n).texture,n.mapping);{let r=n.image;if(r&&r.height>0){let i=new Ls(r.height);return i.fromEquirectangularTexture(e,n),t.set(n,i),n.addEventListener(`dispose`,l),s(i.texture,n.mapping)}return null}}}return n}function o(t){if(t&&t.isTexture&&t.isPMREMTexture!==!0){let i=t.mapping,a=i===303||i===304,o=i===301||i===302;if(a||o){let i=n.get(t),s=i===void 0?0:i.texture.pmremVersion;if(t.isRenderTargetTexture&&t.pmremVersion!==s)return r===null&&(r=new Ks(e)),i=a?r.fromEquirectangular(t,i):r.fromCubemap(t,i),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),i.texture;if(i!==void 0)return i.texture;{let s=t.image;return a&&s&&s.height>0||o&&s&&c(s)?(r===null&&(r=new Ks(e)),i=a?r.fromEquirectangular(t):r.fromCubemap(t),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),t.addEventListener(`dispose`,u),i.texture):null}}}return t}function s(e,t){return t===303?e.mapping=301:t===304&&(e.mapping=302),e}function c(e){let t=0;for(let n=0;n<6;n++)e[n]!==void 0&&t++;return t===6}function l(e){let n=e.target;n.removeEventListener(`dispose`,l);let r=t.get(n);r!==void 0&&(t.delete(n),r.dispose())}function u(e){let t=e.target;t.removeEventListener(`dispose`,u);let r=n.get(t);r!==void 0&&(n.delete(t),r.dispose())}function d(){t=new WeakMap,n=new WeakMap,r!==null&&(r.dispose(),r=null)}return{get:i,dispose:d}}function tc(e){let t={};function n(n){if(t[n]!==void 0)return t[n];let r=e.getExtension(n);return t[n]=r,r}return{has:function(e){return n(e)!==null},init:function(){n(`EXT_color_buffer_float`),n(`WEBGL_clip_cull_distance`),n(`OES_texture_float_linear`),n(`EXT_color_buffer_half_float`),n(`WEBGL_multisampled_render_to_texture`),n(`WEBGL_render_shared_exponent`)},get:function(e){let t=n(e);return t===null&&ct(`WebGLRenderer: `+e+` extension not supported.`),t}}}function nc(e,t,n,r){let i={},a=new WeakMap,o=new FinalizationRegistry(e=>delete i[e]);function s(e){c(e.target)}function c(e){e.index!==null&&t.remove(e.index);for(let n in e.attributes)t.remove(e.attributes[n]);e.removeEventListener(`dispose`,s),delete i[e.id],o.unregister(e);let c=a.get(e);c&&(t.remove(c),a.delete(e)),r.releaseStatesOfGeometry(e),e.isInstancedBufferGeometry===!0&&delete e._maxInstanceCount,n.memory.geometries--}function l(e,t){return i[t.id]===void 0&&(t.addEventListener(`dispose`,s),i[t.id]=new WeakRef(t),o.register(t,t.id,t),n.memory.geometries++),t}function u(n){let r=n.attributes;for(let n in r)t.update(r[n],e.ARRAY_BUFFER)}function d(e){let n=e.index,r=e.attributes.position,i=0;if(r===void 0)return;let o=n===null?r.array.length/3-1:n.array.length,s=new(r.count>=65535?fr:dr)(Math.ceil(o/3)*6,1),c=s.array;if(n!==null){let e=n.array;i=n.version;for(let t=0,n=0;t<o;t+=3){let r=e[t+0],i=e[t+1],a=e[t+2];c[n++]=r,c[n++]=i,c[n++]=i,c[n++]=a,c[n++]=a,c[n++]=r}}else{i=r.version;for(let e=0,t=0;e<o;e+=3){let n=e+0,r=e+1,i=e+2;c[t++]=n,c[t++]=r,c[t++]=r,c[t++]=i,c[t++]=i,c[t++]=n}}s.version=i;let l=a.get(e);l&&t.remove(l),a.set(e,s)}function f(e){let t=a.get(e);if(t){let n=e.index;n!==null&&t.version<n.version&&d(e)}else d(e);return a.get(e)}function p(){for(let e in i){let t=i[e].deref();t!==void 0&&c(t)}}return{get:l,update:u,getWireframeAttribute:f,dispose:p}}function rc(e,t,n){let r,i,a;this.setMode=function(e){r=e},this.setIndex=function(e){i=e.type,a=e.bytesPerElement},this.render=function(t,o){e.drawElements(r,o,i,t*a),n.update(o,r,1)},this.renderInstances=function(t,o,s){s!==0&&(e.drawElementsInstanced(r,o,i,t*a,s),n.update(o,r,s))},this.renderMultiDraw=function(e,a,o){if(o===0)return;t.get(`WEBGL_multi_draw`).multiDrawElementsWEBGL(r,a,0,i,e,0,o);let s=0;for(let e=0;e<o;e++)s+=a[e];n.update(s,r,1)}}function ic(e){let t={geometries:0,textures:0},n={frame:0,calls:0,triangles:0,points:0,lines:0};function r(t,r,i){switch(n.calls++,r){case e.TRIANGLES:n.triangles+=t/3*i;break;case e.LINES:n.lines+=t/2*i;break;case e.LINE_STRIP:n.lines+=i*(t-1);break;case e.LINE_LOOP:n.lines+=i*t;break;case e.POINTS:n.points+=i*t;break;default:st(`WebGLInfo: Unknown draw mode:`,r)}}function i(){n.calls=0,n.triangles=0,n.points=0,n.lines=0}return{memory:t,render:n,programs:null,autoReset:!0,reset:i,update:r}}function ac(e,t,n){let r=new WeakMap,i=new Ht;function a(a,o,s){let c=a.morphTargetInfluences,l=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,u=l===void 0?0:l.length,d=r.get(o);if(d===void 0||d.count!==u){d!==void 0&&d.texture.dispose();let e=o.morphAttributes.position!==void 0,n=o.morphAttributes.normal!==void 0,a=o.morphAttributes.color!==void 0,s=o.morphAttributes.position||[],c=o.morphAttributes.normal||[],l=o.morphAttributes.color||[],f=0;e===!0&&(f=1),n===!0&&(f=2),a===!0&&(f=3);let p=o.attributes.position.count*f,m=1;p>t.maxTextureSize&&(m=Math.ceil(p/t.maxTextureSize),p=t.maxTextureSize);let h=new Float32Array(p*m*4*u),g=new Gt(h,p,m,u);g.type=D,g.needsUpdate=!0;let _=f*4;for(let t=0;t<u;t++){let r=s[t],o=c[t],u=l[t],d=p*m*4*t;for(let t=0;t<r.count;t++){let s=t*_;e===!0&&(i.fromBufferAttribute(r,t),h[d+s+0]=i.x,h[d+s+1]=i.y,h[d+s+2]=i.z,h[d+s+3]=0),n===!0&&(i.fromBufferAttribute(o,t),h[d+s+4]=i.x,h[d+s+5]=i.y,h[d+s+6]=i.z,h[d+s+7]=0),a===!0&&(i.fromBufferAttribute(u,t),h[d+s+8]=i.x,h[d+s+9]=i.y,h[d+s+10]=i.z,h[d+s+11]=u.itemSize===4?i.w:1)}}d={count:u,texture:g,size:new W(p,m)},r.set(o,d);function v(){g.dispose(),r.delete(o),o.removeEventListener(`dispose`,v)}o.addEventListener(`dispose`,v)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)s.getUniforms().setValue(e,`morphTexture`,a.morphTexture,n);else{let t=0;for(let e=0;e<c.length;e++)t+=c[e];let n=o.morphTargetsRelative?1:1-t;s.getUniforms().setValue(e,`morphTargetBaseInfluence`,n),s.getUniforms().setValue(e,`morphTargetInfluences`,c)}s.getUniforms().setValue(e,`morphTargetsTexture`,d.texture,n),s.getUniforms().setValue(e,`morphTargetsTextureSize`,d.size)}return{update:a}}function oc(e,t,n,r,i){let a=new WeakMap;function o(r){let o=i.render.frame,s=r.geometry,l=t.get(r,s);if(a.get(l)!==o&&(t.update(l),a.set(l,o)),r.isInstancedMesh&&(r.hasEventListener(`dispose`,c)===!1&&r.addEventListener(`dispose`,c),a.get(r)!==o&&(n.update(r.instanceMatrix,e.ARRAY_BUFFER),r.instanceColor!==null&&n.update(r.instanceColor,e.ARRAY_BUFFER),a.set(r,o))),r.isSkinnedMesh){let e=r.skeleton;a.get(e)!==o&&(e.update(),a.set(e,o))}return l}function s(){a=new WeakMap}function c(e){let t=e.target;t.removeEventListener(`dispose`,c),r.releaseStatesOfObject(t),n.remove(t.instanceMatrix),t.instanceColor!==null&&n.remove(t.instanceColor)}return{update:o,dispose:s}}var sc={1:`LINEAR_TONE_MAPPING`,2:`REINHARD_TONE_MAPPING`,3:`CINEON_TONE_MAPPING`,4:`ACES_FILMIC_TONE_MAPPING`,6:`AGX_TONE_MAPPING`,7:`NEUTRAL_TONE_MAPPING`,5:`CUSTOM_TONE_MAPPING`};function cc(e,t,n,r,i,a){let o=new Wt(t,n,{type:e,depthBuffer:i,stencilBuffer:a,samples:r?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),s=null,c=null,l=null,u=new Tr;u.setAttribute(`position`,new pr([-1,3,0,-1,-1,0,3,-1,0],3)),u.setAttribute(`uv`,new pr([0,2,0,0,2,0],2));let d=new go({uniforms:{tDiffuse:{value:null}},vertexShader:`
			precision highp float;

			uniform mat4 modelViewMatrix;
			uniform mat4 projectionMatrix;

			attribute vec3 position;
			attribute vec2 uv;

			varying vec2 vUv;

			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			}`,fragmentShader:`
			precision highp float;

			uniform sampler2D tDiffuse;

			varying vec2 vUv;

			#include <tonemapping_pars_fragment>
			#include <colorspace_pars_fragment>

			void main() {
				gl_FragColor = texture2D( tDiffuse, vUv );

				#ifdef LINEAR_TONE_MAPPING
					gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );
				#elif defined( REINHARD_TONE_MAPPING )
					gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );
				#elif defined( CINEON_TONE_MAPPING )
					gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );
				#elif defined( ACES_FILMIC_TONE_MAPPING )
					gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );
				#elif defined( AGX_TONE_MAPPING )
					gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );
				#elif defined( NEUTRAL_TONE_MAPPING )
					gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );
				#elif defined( CUSTOM_TONE_MAPPING )
					gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );
				#endif

				#ifdef SRGB_TRANSFER
					gl_FragColor = sRGBTransferOETF( gl_FragColor );
				#endif
			}`,depthTest:!1,depthWrite:!1}),f=new Yr(u,d),p=new rs(-1,1,1,-1,0,1),m=null,h=null,g=!1,_,v=null,y=[],b=!1;this.setSize=function(e,t){o.setSize(e,t),s!==null&&s.setSize(e,t),c!==null&&c.setSize(e,t);for(let n=0;n<y.length;n++){let r=y[n];r.setSize&&r.setSize(e,t)}},this.setEffects=function(e){y=e,b=y.length>0&&y[0].isRenderPass===!0;let t=o.width,n=o.height;y.length>0&&s===null&&(s=new Wt(t,n,{type:O,depthBuffer:!1,stencilBuffer:!1}),c=new Wt(t,n,{type:O,depthBuffer:!1,stencilBuffer:!1}));let r=i===!0&&y.some(e=>e.needsDepthTexture===!0);r!==(o.depthTexture!==null)&&(r===!0&&l===null&&(l=new Ai(t,n),a===!0&&(l.format=ie,l.type=ee)),o.dispose(),o.depthTexture=r?l:null,o.resolveDepthBuffer=r,o.storeMultisampledDepthBuffer=r);for(let e=0;e<y.length;e++){let i=y[e];i.setSize&&i.setSize(t,n),r&&i.needsDepthTexture===!0&&i.setDepthTexture&&i.setDepthTexture(l)}},this.begin=function(e,t){if(g||e.toneMapping===0&&y.length===0)return!1;if(v=t,t!==null){let e=t.width,n=t.height;(o.width!==e||o.height!==n)&&this.setSize(e,n)}return b===!1&&e.setRenderTarget(o),_=e.toneMapping,e.toneMapping=0,!0},this.hasRenderPass=function(){return b},this.end=function(e,t){e.toneMapping=_,g=!0;let n=o,r=s;for(let i=0;i<y.length;i++){let a=y[i];a.enabled!==!1&&(a.render(e,r,n,t),a.needsSwap!==!1&&(n=r,r=r===s?c:s))}if(m!==e.outputColorSpace||h!==e.toneMapping){m=e.outputColorSpace,h=e.toneMapping,d.defines={},jt.getTransfer(m)===`srgb`&&(d.defines.SRGB_TRANSFER=``);let t=sc[h];t&&(d.defines[t]=``),d.needsUpdate=!0}d.uniforms.tDiffuse.value=n.texture,e.setRenderTarget(v),e.render(f,p),v=null,g=!1},this.isCompositing=function(){return g},this.dispose=function(){o.dispose(),s!==null&&s.dispose(),c!==null&&c.dispose(),u.dispose(),d.dispose()}}var lc=new Vt,uc=new Ai(1,1),dc=new ji(1),fc=new Gt,pc=new Kt,mc=new Oi,hc=[],gc=[],_c=new Float32Array(16),vc=new Float32Array(9),yc=new Float32Array(4);function bc(e,t,n){let r=e[0];if(r<=0||r>0)return e;let i=t*n,a=hc[i];if(a===void 0&&(a=new Float32Array(i),hc[i]=a),t!==0){r.toArray(a,0);for(let r=1,i=0;r!==t;++r)i+=n,e[r].toArray(a,i)}return a}function xc(e,t){if(e.length!==t.length)return!1;for(let n=0,r=e.length;n<r;n++)if(e[n]!==t[n])return!1;return!0}function Sc(e,t){for(let n=0,r=t.length;n<r;n++)e[n]=t[n]}function Cc(e,t){let n=gc[t];n===void 0&&(n=new Int32Array(t),gc[t]=n);for(let r=0;r!==t;++r)n[r]=e.allocateTextureUnit();return n}function wc(e,t){let n=this.cache;n[0]!==t&&(e.uniform1f(this.addr,t),n[0]=t)}function Tc(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2f(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(xc(n,t))return;e.uniform2fv(this.addr,t),Sc(n,t)}}function Ec(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3f(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else if(t.r!==void 0)(n[0]!==t.r||n[1]!==t.g||n[2]!==t.b)&&(e.uniform3f(this.addr,t.r,t.g,t.b),n[0]=t.r,n[1]=t.g,n[2]=t.b);else{if(xc(n,t))return;e.uniform3fv(this.addr,t),Sc(n,t)}}function Dc(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4f(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(xc(n,t))return;e.uniform4fv(this.addr,t),Sc(n,t)}}function Oc(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(xc(n,t))return;e.uniformMatrix2fv(this.addr,!1,t),Sc(n,t)}else{if(xc(n,r))return;yc.set(r),e.uniformMatrix2fv(this.addr,!1,yc),Sc(n,r)}}function kc(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(xc(n,t))return;e.uniformMatrix3fv(this.addr,!1,t),Sc(n,t)}else{if(xc(n,r))return;vc.set(r),e.uniformMatrix3fv(this.addr,!1,vc),Sc(n,r)}}function Ac(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(xc(n,t))return;e.uniformMatrix4fv(this.addr,!1,t),Sc(n,t)}else{if(xc(n,r))return;_c.set(r),e.uniformMatrix4fv(this.addr,!1,_c),Sc(n,r)}}function jc(e,t){let n=this.cache;n[0]!==t&&(e.uniform1i(this.addr,t),n[0]=t)}function Mc(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2i(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(xc(n,t))return;e.uniform2iv(this.addr,t),Sc(n,t)}}function Nc(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3i(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(xc(n,t))return;e.uniform3iv(this.addr,t),Sc(n,t)}}function Pc(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4i(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(xc(n,t))return;e.uniform4iv(this.addr,t),Sc(n,t)}}function Fc(e,t){let n=this.cache;n[0]!==t&&(e.uniform1ui(this.addr,t),n[0]=t)}function Ic(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2ui(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(xc(n,t))return;e.uniform2uiv(this.addr,t),Sc(n,t)}}function Lc(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3ui(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(xc(n,t))return;e.uniform3uiv(this.addr,t),Sc(n,t)}}function Rc(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4ui(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(xc(n,t))return;e.uniform4uiv(this.addr,t),Sc(n,t)}}function zc(e){return e.version===0&&(e.compareFunction=519,e.needsUpdate=!0),e}function Bc(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i);let a;a=this.type===e.SAMPLER_2D_SHADOW?zc(uc):lc,n.setTexture2D(t||a,i)}function Vc(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture3D(t||pc,i)}function Hc(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i);let a;a=this.type===e.SAMPLER_CUBE_SHADOW?zc(dc):mc,n.setTextureCube(t||a,i)}function Uc(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture2DArray(t||fc,i)}function Wc(e){switch(e){case 5126:return wc;case 35664:return Tc;case 35665:return Ec;case 35666:return Dc;case 35674:return Oc;case 35675:return kc;case 35676:return Ac;case 5124:case 35670:return jc;case 35667:case 35671:return Mc;case 35668:case 35672:return Nc;case 35669:case 35673:return Pc;case 5125:return Fc;case 36294:return Ic;case 36295:return Lc;case 36296:return Rc;case 35678:case 36198:case 36298:case 36306:case 35682:return Bc;case 35679:case 36299:case 36307:return Vc;case 35680:case 36300:case 36308:case 36293:return Hc;case 36289:case 36303:case 36311:case 36292:return Uc}}function Gc(e,t){e.uniform1fv(this.addr,t)}function Kc(e,t){let n=bc(t,this.size,2);e.uniform2fv(this.addr,n)}function qc(e,t){let n=bc(t,this.size,3);e.uniform3fv(this.addr,n)}function Jc(e,t){let n=bc(t,this.size,4);e.uniform4fv(this.addr,n)}function Yc(e,t){let n=bc(t,this.size,4);e.uniformMatrix2fv(this.addr,!1,n)}function Xc(e,t){let n=bc(t,this.size,9);e.uniformMatrix3fv(this.addr,!1,n)}function Zc(e,t){let n=bc(t,this.size,16);e.uniformMatrix4fv(this.addr,!1,n)}function Qc(e,t){e.uniform1iv(this.addr,t)}function $c(e,t){e.uniform2iv(this.addr,t)}function el(e,t){e.uniform3iv(this.addr,t)}function tl(e,t){e.uniform4iv(this.addr,t)}function nl(e,t){e.uniform1uiv(this.addr,t)}function rl(e,t){e.uniform2uiv(this.addr,t)}function il(e,t){e.uniform3uiv(this.addr,t)}function al(e,t){e.uniform4uiv(this.addr,t)}function ol(e,t,n){let r=this.cache,i=t.length,a=Cc(n,i);xc(r,a)||(e.uniform1iv(this.addr,a),Sc(r,a));let o;o=this.type===e.SAMPLER_2D_SHADOW?zc(uc):lc;for(let e=0;e!==i;++e)n.setTexture2D(t[e]||o,a[e])}function sl(e,t,n){let r=this.cache,i=t.length,a=Cc(n,i);xc(r,a)||(e.uniform1iv(this.addr,a),Sc(r,a));for(let e=0;e!==i;++e)n.setTexture3D(t[e]||pc,a[e])}function cl(e,t,n){let r=this.cache,i=t.length,a=Cc(n,i);xc(r,a)||(e.uniform1iv(this.addr,a),Sc(r,a));let o;o=this.type===e.SAMPLER_CUBE_SHADOW?zc(dc):mc;for(let e=0;e!==i;++e)n.setTextureCube(t[e]||o,a[e])}function ll(e,t,n){let r=this.cache,i=t.length,a=Cc(n,i);xc(r,a)||(e.uniform1iv(this.addr,a),Sc(r,a));for(let e=0;e!==i;++e)n.setTexture2DArray(t[e]||fc,a[e])}function ul(e){switch(e){case 5126:return Gc;case 35664:return Kc;case 35665:return qc;case 35666:return Jc;case 35674:return Yc;case 35675:return Xc;case 35676:return Zc;case 5124:case 35670:return Qc;case 35667:case 35671:return $c;case 35668:case 35672:return el;case 35669:case 35673:return tl;case 5125:return nl;case 36294:return rl;case 36295:return il;case 36296:return al;case 35678:case 36198:case 36298:case 36306:case 35682:return ol;case 35679:case 36299:case 36307:return sl;case 35680:case 36300:case 36308:case 36293:return cl;case 36289:case 36303:case 36311:case 36292:return ll}}var dl=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=Wc(t.type)}},fl=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=ul(t.type)}},pl=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){let r=this.seq;for(let i=0,a=r.length;i!==a;++i){let a=r[i];a.setValue(e,t[a.id],n)}}},ml=/(\w+)(\])?(\[|\.)?/g;function hl(e,t){e.seq.push(t),e.map[t.id]=t}function gl(e,t,n){let r=e.name,i=r.length;for(ml.lastIndex=0;;){let a=ml.exec(r),o=ml.lastIndex,s=a[1],c=a[2]===`]`,l=a[3];if(c&&(s|=0),l===void 0||l===`[`&&o+2===i){hl(n,l===void 0?new dl(s,e,t):new fl(s,e,t));break}{let e=n.map[s];e===void 0&&(e=new pl(s),hl(n,e)),n=e}}}var _l=class{constructor(e,t){this.seq=[],this.map={};let n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let r=0;r<n;++r){let n=e.getActiveUniform(t,r);gl(n,e.getUniformLocation(t,n.name),this)}let r=[],i=[];for(let t of this.seq)t.type===e.SAMPLER_2D_SHADOW||t.type===e.SAMPLER_CUBE_SHADOW||t.type===e.SAMPLER_2D_ARRAY_SHADOW?r.push(t):i.push(t);r.length>0&&(this.seq=r.concat(i))}setValue(e,t,n,r){let i=this.map[t];i!==void 0&&i.setValue(e,n,r)}setOptional(e,t,n){let r=t[n];r!==void 0&&this.setValue(e,n,r)}static upload(e,t,n,r){for(let i=0,a=t.length;i!==a;++i){let a=t[i],o=n[a.id];o.needsUpdate!==!1&&a.setValue(e,o.value,r)}}static seqWithValue(e,t){let n=[];for(let r=0,i=e.length;r!==i;++r){let i=e[r];i.id in t&&n.push(i)}return n}};function vl(e,t,n){let r=e.createShader(t);return e.shaderSource(r,n),e.compileShader(r),r}var yl=37297,bl=0;function xl(e,t){let n=e.split(`
`),r=[],i=Math.max(t-6,0),a=Math.min(t+6,n.length);for(let e=i;e<a;e++){let i=e+1;r.push(`${i===t?`>`:` `} ${i}: ${n[e]}`)}return r.join(`
`)}var Sl=new Et;function Cl(e){jt._getMatrix(Sl,jt.workingColorSpace,e);let t=`mat3( ${Sl.elements.map(e=>e.toFixed(4))} )`;switch(jt.getTransfer(e)){case qe:return[t,`LinearTransferOETF`];case Je:return[t,`sRGBTransferOETF`];default:return U(`WebGLProgram: Unsupported color space: `,e),[t,`LinearTransferOETF`]}}function wl(e,t,n){let r=e.getShaderParameter(t,e.COMPILE_STATUS),i=(e.getShaderInfoLog(t)||``).trim();if(r&&i===``)return``;let a=/ERROR: 0:(\d+)/.exec(i);if(a){let r=parseInt(a[1]);return n.toUpperCase()+`

`+i+`

`+xl(e.getShaderSource(t),r)}return i}function Tl(e,t){let n=Cl(t);return[`vec4 ${e}( vec4 value ) {`,`	return ${n[1]}( vec4( ${n[0]} * value.rgb, value.a ) );`,`}`].join(`
`)}var El={1:`Linear`,2:`Reinhard`,3:`Cineon`,4:`ACESFilmic`,6:`AgX`,7:`Neutral`,5:`Custom`};function Dl(e,t){let n=El[t];return n===void 0?(U(`WebGLProgram: Unsupported toneMapping:`,t),`vec3 `+e+`( vec3 color ) { return LinearToneMapping( color ); }`):`vec3 `+e+`( vec3 color ) { return `+n+`ToneMapping( color ); }`}var Ol=new G;function kl(){return jt.getLuminanceCoefficients(Ol),[`float luminance( const in vec3 rgb ) {`,`	const vec3 weights = vec3( ${Ol.x.toFixed(4)}, ${Ol.y.toFixed(4)}, ${Ol.z.toFixed(4)} );`,`	return dot( weights, rgb );`,`}`].join(`
`)}function Al(e){return[e.extensionClipCullDistance?`#extension GL_ANGLE_clip_cull_distance : require`:``,e.extensionMultiDraw?`#extension GL_ANGLE_multi_draw : require`:``].filter(Nl).join(`
`)}function jl(e){let t=[];for(let n in e){let r=e[n];r!==!1&&t.push(`#define `+n+` `+r)}return t.join(`
`)}function Ml(e,t){let n={},r=e.getProgramParameter(t,e.ACTIVE_ATTRIBUTES);for(let i=0;i<r;i++){let r=e.getActiveAttrib(t,i),a=r.name,o=1;r.type===e.FLOAT_MAT2&&(o=2),r.type===e.FLOAT_MAT3&&(o=3),r.type===e.FLOAT_MAT4&&(o=4),n[a]={type:r.type,location:e.getAttribLocation(t,a),locationSize:o}}return n}function Nl(e){return e!==``}function Pl(e,t){let n=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return e.replace(/NUM_SUN_LIGHTS/g,t.numSunLights).replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,n).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,t.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,t.numLightProbeGrids)}function Fl(e,t){return e.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var Il=/^[ \t]*#include +<([\w\d./]+)>/gm;function Ll(e){return e.replace(Il,Rl)}function Rl(e,t){let n=Ds[t];if(n===void 0)throw Error(`THREE.WebGLProgram: Can not resolve #include <`+t+`>`);return Ll(n)}var zl=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function Bl(e){return e.replace(zl,Vl)}function Vl(e,t,n,r){let i=``;for(let e=parseInt(t);e<parseInt(n);e++)i+=r.replace(/\[\s*i\s*\]/g,`[ `+e+` ]`).replace(/UNROLLED_LOOP_INDEX/g,e);return i}function Hl(e){let t=`precision ${e.precision} float;
	precision ${e.precision} int;
	precision ${e.precision} sampler2D;
	precision ${e.precision} samplerCube;
	precision ${e.precision} sampler3D;
	precision ${e.precision} sampler2DArray;
	precision ${e.precision} sampler2DShadow;
	precision ${e.precision} samplerCubeShadow;
	precision ${e.precision} sampler2DArrayShadow;
	precision ${e.precision} isampler2D;
	precision ${e.precision} isampler3D;
	precision ${e.precision} isamplerCube;
	precision ${e.precision} isampler2DArray;
	precision ${e.precision} usampler2D;
	precision ${e.precision} usampler3D;
	precision ${e.precision} usamplerCube;
	precision ${e.precision} usampler2DArray;
	`;return e.precision===`highp`?t+=`
#define HIGH_PRECISION`:e.precision===`mediump`?t+=`
#define MEDIUM_PRECISION`:e.precision===`lowp`&&(t+=`
#define LOW_PRECISION`),t}var Ul={1:`SHADOWMAP_TYPE_PCF`,3:`SHADOWMAP_TYPE_VSM`};function Wl(e){return Ul[e.shadowMapType]||`SHADOWMAP_TYPE_BASIC`}var Gl={302:`ENVMAP_MODE_REFRACTION`};function Kl(e){return e.envMap===!1?`ENVMAP_MODE_REFLECTION`:Gl[e.envMapMode]||`ENVMAP_MODE_REFLECTION`}var ql={0:`ENVMAP_BLENDING_MULTIPLY`,1:`ENVMAP_BLENDING_MIX`,2:`ENVMAP_BLENDING_ADD`};function Jl(e){return e.envMap===!1?`ENVMAP_BLENDING_NONE`:ql[e.combine]||`ENVMAP_BLENDING_NONE`}function Yl(e,t,n,r){let i=e.getContext(),a=n.defines,o=n.vertexShader,s=n.fragmentShader,c=Wl(n),l=n.envMapPMREM===!0?`ENVMAP_TYPE_PMREM`:`ENVMAP_TYPE_CUBE`,u=Kl(n),d=Jl(n),f=Al(n),p=jl(a),m=i.createProgram(),h,g,_=n.glslVersion?`#version `+n.glslVersion+`
`:``;n.isRawShaderMaterial?(h=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p].filter(Nl).join(`
`),h.length>0&&(h+=`
`),g=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p].filter(Nl).join(`
`),g.length>0&&(g+=`
`)):(h=[Hl(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p,n.extensionClipCullDistance?`#define USE_CLIP_DISTANCE`:``,n.batching?`#define USE_BATCHING`:``,n.batchingColor?`#define USE_BATCHING_COLOR`:``,n.instancing?`#define USE_INSTANCING`:``,n.instancingColor?`#define USE_INSTANCING_COLOR`:``,n.instancingMorph?`#define USE_INSTANCING_MORPH`:``,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.map?`#define USE_MAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+u:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.displacementMap?`#define USE_DISPLACEMENTMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.mapUv?`#define MAP_UV `+n.mapUv:``,n.alphaMapUv?`#define ALPHAMAP_UV `+n.alphaMapUv:``,n.lightMapUv?`#define LIGHTMAP_UV `+n.lightMapUv:``,n.aoMapUv?`#define AOMAP_UV `+n.aoMapUv:``,n.emissiveMapUv?`#define EMISSIVEMAP_UV `+n.emissiveMapUv:``,n.bumpMapUv?`#define BUMPMAP_UV `+n.bumpMapUv:``,n.normalMapUv?`#define NORMALMAP_UV `+n.normalMapUv:``,n.displacementMapUv?`#define DISPLACEMENTMAP_UV `+n.displacementMapUv:``,n.metalnessMapUv?`#define METALNESSMAP_UV `+n.metalnessMapUv:``,n.roughnessMapUv?`#define ROUGHNESSMAP_UV `+n.roughnessMapUv:``,n.anisotropyMapUv?`#define ANISOTROPYMAP_UV `+n.anisotropyMapUv:``,n.clearcoatMapUv?`#define CLEARCOATMAP_UV `+n.clearcoatMapUv:``,n.clearcoatNormalMapUv?`#define CLEARCOAT_NORMALMAP_UV `+n.clearcoatNormalMapUv:``,n.clearcoatRoughnessMapUv?`#define CLEARCOAT_ROUGHNESSMAP_UV `+n.clearcoatRoughnessMapUv:``,n.diffuseRoughnessMapUv?`#define DIFFUSE_ROUGHNESSMAP_UV `+n.diffuseRoughnessMapUv:``,n.iridescenceMapUv?`#define IRIDESCENCEMAP_UV `+n.iridescenceMapUv:``,n.iridescenceThicknessMapUv?`#define IRIDESCENCE_THICKNESSMAP_UV `+n.iridescenceThicknessMapUv:``,n.sheenColorMapUv?`#define SHEEN_COLORMAP_UV `+n.sheenColorMapUv:``,n.sheenRoughnessMapUv?`#define SHEEN_ROUGHNESSMAP_UV `+n.sheenRoughnessMapUv:``,n.specularMapUv?`#define SPECULARMAP_UV `+n.specularMapUv:``,n.specularColorMapUv?`#define SPECULAR_COLORMAP_UV `+n.specularColorMapUv:``,n.specularIntensityMapUv?`#define SPECULAR_INTENSITYMAP_UV `+n.specularIntensityMapUv:``,n.transmissionMapUv?`#define TRANSMISSIONMAP_UV `+n.transmissionMapUv:``,n.thicknessMapUv?`#define THICKNESSMAP_UV `+n.thicknessMapUv:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexNormals?`#define HAS_NORMAL`:``,n.vertexColors?`#define USE_COLOR`:``,n.vertexAlphas?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.flatShading?`#define FLAT_SHADED`:``,n.skinning?`#define USE_SKINNING`:``,n.morphTargets?`#define USE_MORPHTARGETS`:``,n.morphNormals&&n.flatShading===!1?`#define USE_MORPHNORMALS`:``,n.morphColors?`#define USE_MORPHCOLORS`:``,n.morphTargetsCount>0?`#define MORPHTARGETS_TEXTURE_STRIDE `+n.morphTextureStride:``,n.morphTargetsCount>0?`#define MORPHTARGETS_COUNT `+n.morphTargetsCount:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.sizeAttenuation?`#define USE_SIZEATTENUATION`:``,n.numLightProbes>0?`#define USE_LIGHT_PROBES`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 modelMatrix;`,`uniform mat4 modelViewMatrix;`,`uniform mat4 projectionMatrix;`,`uniform mat4 viewMatrix;`,`uniform mat3 normalMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,`#ifdef USE_INSTANCING`,`	attribute mat4 instanceMatrix;`,`#endif`,`#ifdef USE_INSTANCING_COLOR`,`	attribute vec3 instanceColor;`,`#endif`,`#ifdef USE_INSTANCING_MORPH`,`	uniform sampler2D morphTexture;`,`#endif`,`attribute vec3 position;`,`attribute vec3 normal;`,`attribute vec2 uv;`,`#ifdef USE_UV1`,`	attribute vec2 uv1;`,`#endif`,`#ifdef USE_UV2`,`	attribute vec2 uv2;`,`#endif`,`#ifdef USE_UV3`,`	attribute vec2 uv3;`,`#endif`,`#ifdef USE_TANGENT`,`	attribute vec4 tangent;`,`#endif`,`#if defined( USE_COLOR_ALPHA )`,`	attribute vec4 color;`,`#elif defined( USE_COLOR )`,`	attribute vec3 color;`,`#endif`,`#ifdef USE_SKINNING`,`	attribute vec4 skinIndex;`,`	attribute vec4 skinWeight;`,`#endif`,`
`].filter(Nl).join(`
`),g=[Hl(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.alphaToCoverage?`#define ALPHA_TO_COVERAGE`:``,n.map?`#define USE_MAP`:``,n.matcap?`#define USE_MATCAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+l:``,n.envMap?`#define `+u:``,n.envMap?`#define `+d:``,n.envMapPMREM?`#define ENVMAP_MAX_LOD `+n.envMapMaxLod+`.0`:``,n.envMapPMREM?`#define ENVMAP_SIZE `+n.envMapSize+`.0`:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.packedNormalMap?`#define USE_PACKED_NORMALMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoat?`#define USE_CLEARCOAT`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughness?`#define USE_DIFFUSE_ROUGHNESS`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.dispersion?`#define USE_DISPERSION`:``,n.retroreflection?`#define USE_RETROREFLECTION`:``,n.iridescence?`#define USE_IRIDESCENCE`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaTest?`#define USE_ALPHATEST`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.sheen?`#define USE_SHEEN`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexColors||n.instancingColor?`#define USE_COLOR`:``,n.vertexAlphas||n.batchingColor?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.gradientMap?`#define USE_GRADIENTMAP`:``,n.flatShading?`#define FLAT_SHADED`:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.premultipliedAlpha?`#define PREMULTIPLIED_ALPHA`:``,n.numLightProbes>0?`#define USE_LIGHT_PROBES`:``,n.decodeVideoTexture?`#define DECODE_VIDEO_TEXTURE`:``,n.decodeVideoTextureEmissive?`#define DECODE_VIDEO_TEXTURE_EMISSIVE`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 viewMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,n.toneMapping===0?``:`#define TONE_MAPPING`,n.toneMapping===0?``:Ds.tonemapping_pars_fragment,n.toneMapping===0?``:Dl(`toneMapping`,n.toneMapping),n.dithering?`#define DITHERING`:``,n.opaque?`#define OPAQUE`:``,Ds.colorspace_pars_fragment,Tl(`linearToOutputTexel`,n.outputColorSpace),kl(),n.useDepthPacking?`#define DEPTH_PACKING `+n.depthPacking:``,`
`].filter(Nl).join(`
`)),o=Ll(o),o=Pl(o,n),o=Fl(o,n),s=Ll(s),s=Pl(s,n),s=Fl(s,n),o=Bl(o),s=Bl(s),n.isRawShaderMaterial!==!0&&(_=`#version 300 es
`,h=[f,`#define attribute in`,`#define varying out`,`#define texture2D texture`].join(`
`)+`
`+h,g=[`#define varying in`,n.glslVersion===`300 es`?``:`layout(location = 0) out highp vec4 pc_fragColor;`,n.glslVersion===`300 es`?``:`#define gl_FragColor pc_fragColor`,`#define gl_FragDepthEXT gl_FragDepth`,`#define texture2D texture`,`#define textureCube texture`,`#define texture2DProj textureProj`,`#define texture2DLodEXT textureLod`,`#define texture2DProjLodEXT textureProjLod`,`#define textureCubeLodEXT textureLod`,`#define texture2DGradEXT textureGrad`,`#define texture2DProjGradEXT textureProjGrad`,`#define textureCubeGradEXT textureGrad`].join(`
`)+`
`+g);let v=_+h+o,y=_+g+s,b=vl(i,i.VERTEX_SHADER,v),x=vl(i,i.FRAGMENT_SHADER,y);i.attachShader(m,b),i.attachShader(m,x),n.index0AttributeName===void 0?n.hasPositionAttribute===!0&&i.bindAttribLocation(m,0,`position`):i.bindAttribLocation(m,0,n.index0AttributeName),i.linkProgram(m);function S(t){if(e.debug.checkShaderErrors){let n=i.getProgramInfoLog(m)||``,r=i.getShaderInfoLog(b)||``,a=i.getShaderInfoLog(x)||``,o=n.trim(),s=r.trim(),c=a.trim(),l=!0,u=!0;if(i.getProgramParameter(m,i.LINK_STATUS)===!1){if(l=!1,typeof e.debug.onShaderError==`function`)e.debug.onShaderError(i,m,b,x);else{let e=wl(i,b,`vertex`),n=wl(i,x,`fragment`);st(`WebGLProgram: Shader Error `+i.getError()+` - VALIDATE_STATUS `+i.getProgramParameter(m,i.VALIDATE_STATUS)+`

Material Name: `+t.name+`
Material Type: `+t.type+`

Program Info Log: `+o+`
`+e+`
`+n)}}else o===``?(s===``||c===``)&&(u=!1):U(`WebGLProgram: Program Info Log:`,o);u&&(t.diagnostics={runnable:l,programLog:o,vertexShader:{log:s,prefix:h},fragmentShader:{log:c,prefix:g}})}i.deleteShader(b),i.deleteShader(x),C=new _l(i,m),w=Ml(i,m)}let C;this.getUniforms=function(){return C===void 0&&S(this),C};let w;this.getAttributes=function(){return w===void 0&&S(this),w};let T=n.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return T===!1&&(T=i.getProgramParameter(m,yl)),T},this.destroy=function(){r.releaseStatesOfProgram(this),i.deleteProgram(m),this.program=void 0},this.type=n.shaderType,this.name=n.shaderName,this.id=bl++,this.cacheKey=t,this.usedTimes=1,this.program=m,this.vertexShader=b,this.fragmentShader=x,this}var Xl=0,Zl=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,n){let r=this._getShaderCacheForMaterial(e);return r.has(t)===!1&&(r.add(t),t.usedTimes++),r.has(n)===!1&&(r.add(n),n.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let e of t)e.usedTimes--,e.usedTimes===0&&this.shaderCache.delete(e.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){let t=this.shaderCache,n=t.get(e);return n===void 0&&(n=new Ql(e),t.set(e,n)),n}},Ql=class{constructor(e){this.id=Xl++,this.code=e,this.usedTimes=0}};function $l(e){return e===1030||e===37490||e===36285}function eu(e,t,n,r,i,a){let o=new an,s=new Zl,c=new Set,l=[],u=new Map,d=r.logarithmicDepthBuffer,f={MeshDepthMaterial:`depth`,MeshDistanceMaterial:`distance`,MeshNormalMaterial:`normal`,MeshBasicMaterial:`basic`,MeshLambertMaterial:`lambert`,MeshPhongMaterial:`phong`,MeshToonMaterial:`toon`,MeshStandardMaterial:`physical`,MeshPhysicalMaterial:`physical`,MeshMatcapMaterial:`matcap`,LineBasicMaterial:`basic`,LineDashedMaterial:`dashed`,PointsMaterial:`points`,ShadowMaterial:`shadow`,SpriteMaterial:`sprite`};function p(e){return c.add(e),e===0?`uv`:`uv${e}`}function m(i,o,l,u,m,h){let g=u.fog,_=m.geometry,v=i.isMeshStandardMaterial||i.isMeshLambertMaterial||i.isMeshPhongMaterial?u.environment:null,y=i.isMeshStandardMaterial||i.isMeshLambertMaterial&&!i.envMap||i.isMeshPhongMaterial&&!i.envMap,b=t.get(i.envMap||v,y),x=f[i.type],S=r.precision;i.precision!==null&&(S=r.getMaxPrecision(i.precision),S!==i.precision&&U(`WebGLProgram.getParameters:`,i.precision,`not supported, using`,S,`instead.`));let C=_.morphAttributes.position||_.morphAttributes.normal||_.morphAttributes.color,w=C===void 0?0:C.length,T=0;_.morphAttributes.position!==void 0&&(T=1),_.morphAttributes.normal!==void 0&&(T=2),_.morphAttributes.color!==void 0&&(T=3);let E,D,O,k;if(x){let e=Os[x];E=e.vertexShader,D=e.fragmentShader}else{E=i.vertexShader,D=i.fragmentShader;let e=s.getVertexShaderStage(i),t=s.getFragmentShaderStage(i);s.update(i,e,t),O=e.id,k=t.id}let A=e.getRenderTarget(),ee=e.state.buffers.depth.getReversed(),te=m.isInstancedMesh===!0,j=m.isBatchedMesh===!0,ne=!!i.map,M=!!i.matcap,N=!!b,re=N&&b.isPMREMTexture===!0,ie=!!i.aoMap,P=!!i.lightMap,ae=!!i.bumpMap&&i.wireframe===!1,F=!!i.normalMap,oe=!!i.displacementMap,se=!!i.emissiveMap,I=!!i.metalnessMap,ce=!!i.roughnessMap,le=i.anisotropy>0,ue=i.clearcoat>0,de=i.diffuseRoughness>0,fe=i.dispersion>0,pe=i.retroreflectivity>0,L=i.iridescence>0,me=i.sheen>0,he=i.transmission>0,ge=le&&!!i.anisotropyMap,R=ue&&!!i.clearcoatMap,_e=ue&&!!i.clearcoatNormalMap,z=ue&&!!i.clearcoatRoughnessMap,ve=de&&!!i.diffuseRoughnessMap,ye=L&&!!i.iridescenceMap,be=L&&!!i.iridescenceThicknessMap,xe=me&&!!i.sheenColorMap,Se=me&&!!i.sheenRoughnessMap,Ce=!!i.specularMap,B=!!i.specularColorMap,we=!!i.specularIntensityMap,Te=he&&!!i.transmissionMap,Ee=he&&!!i.thicknessMap,De=!!i.gradientMap,Oe=!!i.alphaMap,V=i.alphaTest>0,ke=!!i.alphaHash,Ae=!!i.extensions,je=0;i.toneMapped&&(A===null||A.isXRRenderTarget===!0)&&(je=e.toneMapping);let H=re?b.isCompressedCubeTexture?b.image[0].mipmaps:b.mipmaps:null,Me={shaderID:x,shaderType:i.type,shaderName:i.name,vertexShader:E,fragmentShader:D,defines:i.defines,customVertexShaderID:O,customFragmentShaderID:k,isRawShaderMaterial:i.isRawShaderMaterial===!0,glslVersion:i.glslVersion,precision:S,batching:j,batchingColor:j&&m._colorsTexture!==null,instancing:te,instancingColor:te&&m.instanceColor!==null,instancingMorph:te&&m.morphTexture!==null,outputColorSpace:A===null?e.outputColorSpace:A.isXRRenderTarget===!0?A.texture.colorSpace:jt.workingColorSpace,alphaToCoverage:!!i.alphaToCoverage,map:ne,matcap:M,envMap:N,envMapMode:N&&b.mapping,envMapPMREM:re,envMapMaxLod:re?H.length-1:null,envMapSize:re?H[0].width:null,aoMap:ie,lightMap:P,bumpMap:ae,normalMap:F,displacementMap:oe,emissiveMap:se,normalMapObjectSpace:F&&i.normalMapType===1,normalMapTangentSpace:F&&i.normalMapType===0,packedNormalMap:F&&i.normalMapType===0&&$l(i.normalMap.format),metalnessMap:I,roughnessMap:ce,anisotropy:le,anisotropyMap:ge,clearcoat:ue,clearcoatMap:R,clearcoatNormalMap:_e,clearcoatRoughnessMap:z,diffuseRoughness:de,diffuseRoughnessMap:ve,dispersion:fe,retroreflection:pe,iridescence:L,iridescenceMap:ye,iridescenceThicknessMap:be,sheen:me,sheenColorMap:xe,sheenRoughnessMap:Se,specularMap:Ce,specularColorMap:B,specularIntensityMap:we,transmission:he,transmissionMap:Te,thicknessMap:Ee,gradientMap:De,opaque:i.transparent===!1&&i.blending===1&&i.alphaToCoverage===!1,alphaMap:Oe,alphaTest:V,alphaHash:ke,combine:i.combine,mapUv:ne&&p(i.map.channel),aoMapUv:ie&&p(i.aoMap.channel),lightMapUv:P&&p(i.lightMap.channel),bumpMapUv:ae&&p(i.bumpMap.channel),normalMapUv:F&&p(i.normalMap.channel),displacementMapUv:oe&&p(i.displacementMap.channel),emissiveMapUv:se&&p(i.emissiveMap.channel),metalnessMapUv:I&&p(i.metalnessMap.channel),roughnessMapUv:ce&&p(i.roughnessMap.channel),anisotropyMapUv:ge&&p(i.anisotropyMap.channel),clearcoatMapUv:R&&p(i.clearcoatMap.channel),clearcoatNormalMapUv:_e&&p(i.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:z&&p(i.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:ve&&p(i.diffuseRoughnessMap.channel),iridescenceMapUv:ye&&p(i.iridescenceMap.channel),iridescenceThicknessMapUv:be&&p(i.iridescenceThicknessMap.channel),sheenColorMapUv:xe&&p(i.sheenColorMap.channel),sheenRoughnessMapUv:Se&&p(i.sheenRoughnessMap.channel),specularMapUv:Ce&&p(i.specularMap.channel),specularColorMapUv:B&&p(i.specularColorMap.channel),specularIntensityMapUv:we&&p(i.specularIntensityMap.channel),transmissionMapUv:Te&&p(i.transmissionMap.channel),thicknessMapUv:Ee&&p(i.thicknessMap.channel),alphaMapUv:Oe&&p(i.alphaMap.channel),vertexTangents:!!_.attributes.tangent&&(F||le),vertexNormals:!!_.attributes.normal,vertexColors:i.vertexColors,vertexAlphas:i.vertexColors===!0&&!!_.attributes.color&&_.attributes.color.itemSize===4,pointsUvs:m.isPoints===!0&&!!_.attributes.uv&&(ne||Oe),fog:!!g,useFog:i.fog===!0,fogExp2:!!g&&g.isFogExp2,flatShading:i.wireframe===!1&&(i.flatShading===!0||_.attributes.normal===void 0&&F===!1&&(i.isMeshLambertMaterial||i.isMeshPhongMaterial||i.isMeshStandardMaterial||i.isMeshPhysicalMaterial)),sizeAttenuation:i.sizeAttenuation===!0,logarithmicDepthBuffer:d,reversedDepthBuffer:ee,skinning:m.isSkinnedMesh===!0,hasPositionAttribute:_.attributes.position!==void 0,morphTargets:_.morphAttributes.position!==void 0,morphNormals:_.morphAttributes.normal!==void 0,morphColors:_.morphAttributes.color!==void 0,morphTargetsCount:w,morphTextureStride:T,numSunLights:o.sun.length,numDirLights:o.directional.length,numPointLights:o.point.length,numSpotLights:o.spot.length,numSpotLightMaps:o.spotLightMap.length,numRectAreaLights:o.rectArea.length,numHemiLights:o.hemi.length,numSunLightShadows:o.sunShadowMap.length,numDirLightShadows:o.directionalShadowMap.length,numPointLightShadows:o.pointShadowMap.length,numSpotLightShadows:o.spotShadowMap.length,numSpotLightShadowsWithMaps:o.numSpotLightShadowsWithMaps,numLightProbes:o.numLightProbes,numLightProbeGrids:h.filter(e=>e.texture!==null).length,numClippingPlanes:a.numPlanes,numClipIntersection:a.numIntersection,dithering:i.dithering,shadowMapEnabled:e.shadowMap.enabled&&l.length>0,shadowMapType:e.shadowMap.type,toneMapping:je,decodeVideoTexture:ne&&i.map.isVideoTexture===!0&&jt.getTransfer(i.map.colorSpace)===`srgb`,decodeVideoTextureEmissive:se&&i.emissiveMap.isVideoTexture===!0&&jt.getTransfer(i.emissiveMap.colorSpace)===`srgb`,premultipliedAlpha:i.premultipliedAlpha,doubleSided:i.side===2,flipSided:i.side===1,useDepthPacking:i.depthPacking>=0,depthPacking:i.depthPacking||0,index0AttributeName:i.index0AttributeName,extensionClipCullDistance:Ae&&i.extensions.clipCullDistance===!0&&n.has(`WEBGL_clip_cull_distance`),extensionMultiDraw:(Ae&&i.extensions.multiDraw===!0||j)&&n.has(`WEBGL_multi_draw`),rendererExtensionParallelShaderCompile:n.has(`KHR_parallel_shader_compile`),customProgramCacheKey:i.customProgramCacheKey()};return Me.vertexUv1s=c.has(1),Me.vertexUv2s=c.has(2),Me.vertexUv3s=c.has(3),c.clear(),Me}function h(t){let n=[];if(t.shaderID?n.push(t.shaderID):(n.push(t.customVertexShaderID),n.push(t.customFragmentShaderID)),t.defines!==void 0)for(let e in t.defines)n.push(e),n.push(t.defines[e]);return t.isRawShaderMaterial===!1&&(g(n,t),_(n,t),n.push(e.outputColorSpace)),n.push(t.customProgramCacheKey),n.join()}function g(e,t){e.push(t.precision),e.push(t.outputColorSpace),e.push(t.envMapMode),e.push(t.envMapPMREM),e.push(t.envMapMaxLod),e.push(t.envMapSize),e.push(t.mapUv),e.push(t.alphaMapUv),e.push(t.lightMapUv),e.push(t.aoMapUv),e.push(t.bumpMapUv),e.push(t.normalMapUv),e.push(t.displacementMapUv),e.push(t.emissiveMapUv),e.push(t.metalnessMapUv),e.push(t.roughnessMapUv),e.push(t.anisotropyMapUv),e.push(t.clearcoatMapUv),e.push(t.clearcoatNormalMapUv),e.push(t.clearcoatRoughnessMapUv),e.push(t.diffuseRoughnessMapUv),e.push(t.iridescenceMapUv),e.push(t.iridescenceThicknessMapUv),e.push(t.sheenColorMapUv),e.push(t.sheenRoughnessMapUv),e.push(t.specularMapUv),e.push(t.specularColorMapUv),e.push(t.specularIntensityMapUv),e.push(t.transmissionMapUv),e.push(t.thicknessMapUv),e.push(t.combine),e.push(t.fogExp2),e.push(t.sizeAttenuation),e.push(t.morphTargetsCount),e.push(t.numSunLights),e.push(t.numDirLights),e.push(t.numPointLights),e.push(t.numSpotLights),e.push(t.numSpotLightMaps),e.push(t.numHemiLights),e.push(t.numRectAreaLights),e.push(t.numSunLightShadows),e.push(t.numDirLightShadows),e.push(t.numPointLightShadows),e.push(t.numSpotLightShadows),e.push(t.numSpotLightShadowsWithMaps),e.push(t.numLightProbes),e.push(t.numLightProbeGrids),e.push(t.shadowMapType),e.push(t.toneMapping),e.push(t.numClippingPlanes),e.push(t.numClipIntersection),e.push(t.depthPacking)}function _(e,t){o.disableAll(),t.instancing&&o.enable(0),t.instancingColor&&o.enable(1),t.instancingMorph&&o.enable(2),t.matcap&&o.enable(3),t.envMap&&o.enable(4),t.normalMapObjectSpace&&o.enable(5),t.normalMapTangentSpace&&o.enable(6),t.clearcoat&&o.enable(7),t.iridescence&&o.enable(8),t.alphaTest&&o.enable(9),t.vertexColors&&o.enable(10),t.vertexAlphas&&o.enable(11),t.vertexUv1s&&o.enable(12),t.vertexUv2s&&o.enable(13),t.vertexUv3s&&o.enable(14),t.vertexTangents&&o.enable(15),t.anisotropy&&o.enable(16),t.alphaHash&&o.enable(17),t.batching&&o.enable(18),t.dispersion&&o.enable(19),t.retroreflection&&o.enable(24),t.diffuseRoughness&&o.enable(25),t.batchingColor&&o.enable(20),t.gradientMap&&o.enable(21),t.packedNormalMap&&o.enable(22),t.vertexNormals&&o.enable(23),e.push(o.mask),o.disableAll(),t.fog&&o.enable(0),t.useFog&&o.enable(1),t.flatShading&&o.enable(2),t.logarithmicDepthBuffer&&o.enable(3),t.reversedDepthBuffer&&o.enable(4),t.skinning&&o.enable(5),t.morphTargets&&o.enable(6),t.morphNormals&&o.enable(7),t.morphColors&&o.enable(8),t.premultipliedAlpha&&o.enable(9),t.shadowMapEnabled&&o.enable(10),t.doubleSided&&o.enable(11),t.flipSided&&o.enable(12),t.useDepthPacking&&o.enable(13),t.dithering&&o.enable(14),t.transmission&&o.enable(15),t.sheen&&o.enable(16),t.opaque&&o.enable(17),t.pointsUvs&&o.enable(18),t.decodeVideoTexture&&o.enable(19),t.decodeVideoTextureEmissive&&o.enable(20),t.alphaToCoverage&&o.enable(21),t.numLightProbeGrids>0&&o.enable(22),t.hasPositionAttribute&&o.enable(23),e.push(o.mask)}function v(e){let t=f[e.type],n;if(t){let e=Os[t];n=fo.clone(e.uniforms)}else n=e.uniforms;return n}function y(t,n){let r=u.get(n);return r===void 0?(r=new Yl(e,n,t,i),l.push(r),u.set(n,r)):++r.usedTimes,r}function b(e){if(--e.usedTimes===0){let t=l.indexOf(e);l[t]=l[l.length-1],l.pop(),u.delete(e.cacheKey),e.destroy()}}function x(e){s.remove(e)}function S(){s.dispose()}return{getParameters:m,getProgramCacheKey:h,getUniforms:v,acquireProgram:y,releaseProgram:b,releaseShaderCache:x,programs:l,dispose:S}}function tu(){let e=new WeakMap;function t(t){return e.has(t)}function n(t){let n=e.get(t);return n===void 0&&(n={},e.set(t,n)),n}function r(t){e.delete(t)}function i(t,n,r){e.get(t)[n]=r}function a(){e=new WeakMap}return{has:t,get:n,remove:r,update:i,dispose:a}}function nu(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.material.id===t.material.id?e.materialVariant===t.materialVariant?e.z===t.z?e.id-t.id:e.z-t.z:e.materialVariant-t.materialVariant:e.material.id-t.material.id:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function ru(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.z===t.z?e.id-t.id:t.z-e.z:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function iu(){let e=[],t=0,n=[],r=[],i=[];function a(){t=0,n.length=0,r.length=0,i.length=0}function o(e){let t=0;return e.isInstancedMesh&&(t+=2),e.isSkinnedMesh&&(t+=1),t}function s(n,r,i,a,s,c){let l=e[t];return l===void 0?(l={id:n.id,object:n,geometry:r,material:i,materialVariant:o(n),groupOrder:a,renderOrder:n.renderOrder,z:s,group:c},e[t]=l):(l.id=n.id,l.object=n,l.geometry=r,l.material=i,l.materialVariant=o(n),l.groupOrder=a,l.renderOrder=n.renderOrder,l.z=s,l.group=c),t++,l}function c(e,t,a,o,c,l,u){u.reversedDepth===!0&&(c=-c);let d=s(e,t,a,o,c,l);a.transmission>0?r.push(d):a.transparent===!0?i.push(d):n.push(d)}function l(e,t,a,o,c,l){let u=s(e,t,a,o,c,l);a.transmission>0?r.unshift(u):a.transparent===!0?i.unshift(u):n.unshift(u)}function u(e,t){n.length>1&&n.sort(e||nu),r.length>1&&r.sort(t||ru),i.length>1&&i.sort(t||ru)}function d(){for(let n=t,r=e.length;n<r;n++){let t=e[n];if(t.id===null)break;t.id=null,t.object=null,t.geometry=null,t.material=null,t.group=null}}return{opaque:n,transmissive:r,transparent:i,init:a,push:c,unshift:l,finish:d,sort:u}}function au(){let e=new WeakMap;function t(t,n){let r=e.get(t),i;return r===void 0?(i=new iu,e.set(t,[i])):n>=r.length?(i=new iu,r.push(i)):i=r[n],i}function n(){e=new WeakMap}return{get:t,dispose:n}}function ou(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:n={direction:new G,color:new K};break;case`SpotLight`:n={position:new G,direction:new G,color:new K,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case`PointLight`:n={position:new G,color:new K,distance:0,decay:0};break;case`HemisphereLight`:n={direction:new G,skyColor:new K,groundColor:new K};break;case`RectAreaLight`:n={color:new K,position:new G,halfWidth:new G,halfHeight:new G}}return e[t.id]=n,n}}}function su(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:case`SpotLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new W};break;case`PointLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new W,shadowCameraNear:1,shadowCameraFar:1e3}}return e[t.id]=n,n}}}var cu=0;function lu(e,t){return(t.castShadow?2:0)-(e.castShadow?2:0)+ +!!t.map-!!e.map}function uu(e){let t=new ou,n=su(),r={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let e=0;e<9;e++)r.probe.push(new G);let i=new G,a=new qt,o=new qt;function s(i){let a=0,o=0,s=0;for(let e=0;e<9;e++)r.probe[e].set(0,0,0);let c=0,l=0,u=0,d=0,f=0,p=0,m=0,h=0,g=0,_=0,v=0,y=0,b=0,x=0;i.sort(lu);for(let e=0,S=i.length;e<S;e++){let S=i[e],C=S.color,w=S.intensity,T=S.distance,E=null;if(S.shadow&&S.shadow.map&&(E=S.shadow.map.texture.format===1030?S.shadow.map.texture:S.shadow.map.depthTexture||S.shadow.map.texture),S.isAmbientLight)a+=C.r*w,o+=C.g*w,s+=C.b*w;else if(S.isLightProbe){for(let e=0;e<9;e++)r.probe[e].addScaledVector(S.sh.coefficients[e],w);x++}else if(S.isSunLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize.copy(e.mapSize).multiply(e.getFrameExtents()),r.sunShadow[l]=t,r.sunShadowMap[l]=E;let i=e.getViewportCount();for(let t=0;t<i;t++)r.sunShadowMatrix[u+t]=e.getMatrix(t),r.sunShadowCascade[u+t]=e._cascadeData[t];u+=i,l++}r.sun[c]=e,c++}else if(S.isDirectionalLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,r.directionalShadow[d]=t,r.directionalShadowMap[d]=E,r.directionalShadowMatrix[d]=S.shadow.matrix,g++}r.directional[d]=e,d++}else if(S.isSpotLight){let e=t.get(S);e.position.setFromMatrixPosition(S.matrixWorld),e.color.copy(C).multiplyScalar(w),e.distance=T,e.coneCos=Math.cos(S.angle),e.penumbraCos=Math.cos(S.angle*(1-S.penumbra)),e.decay=S.decay,r.spot[p]=e;let i=S.shadow;if(S.map&&(r.spotLightMap[y]=S.map,y++,i.updateMatrices(S),S.castShadow&&b++),r.spotLightMatrix[p]=i.matrix,S.castShadow){let e=n.get(S);e.shadowIntensity=i.intensity,e.shadowBias=i.bias,e.shadowNormalBias=i.normalBias,e.shadowRadius=i.radius,e.shadowMapSize=i.mapSize,r.spotShadow[p]=e,r.spotShadowMap[p]=E,v++}p++}else if(S.isRectAreaLight){let e=t.get(S);e.color.copy(C).multiplyScalar(w),e.halfWidth.set(S.width*.5,0,0),e.halfHeight.set(0,S.height*.5,0),r.rectArea[m]=e,m++}else if(S.isPointLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),e.distance=S.distance,e.decay=S.decay,S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,t.shadowCameraNear=e.camera.near,t.shadowCameraFar=e.camera.far,r.pointShadow[f]=t,r.pointShadowMap[f]=E,r.pointShadowMatrix[f]=S.shadow.matrix,_++}r.point[f]=e,f++}else if(S.isHemisphereLight){let e=t.get(S);e.skyColor.copy(S.color).multiplyScalar(w),e.groundColor.copy(S.groundColor).multiplyScalar(w),r.hemi[h]=e,h++}}m>0&&(e.has(`OES_texture_float_linear`)===!0?(r.rectAreaLTC1=q.LTC_FLOAT_1,r.rectAreaLTC2=q.LTC_FLOAT_2):(r.rectAreaLTC1=q.LTC_HALF_1,r.rectAreaLTC2=q.LTC_HALF_2)),r.ambient[0]=a,r.ambient[1]=o,r.ambient[2]=s;let S=r.hash;(S.sunLength!==c||S.directionalLength!==d||S.pointLength!==f||S.spotLength!==p||S.rectAreaLength!==m||S.hemiLength!==h||S.numSunShadows!==l||S.numDirectionalShadows!==g||S.numPointShadows!==_||S.numSpotShadows!==v||S.numSpotMaps!==y||S.numLightProbes!==x)&&(r.sun.length=c,r.directional.length=d,r.spot.length=p,r.rectArea.length=m,r.point.length=f,r.hemi.length=h,r.sunShadow.length=l,r.sunShadowMap.length=l,r.sunShadowMatrix.length=u,r.sunShadowCascade.length=u,r.directionalShadow.length=g,r.directionalShadowMap.length=g,r.directionalShadowMatrix.length=g,r.pointShadow.length=_,r.pointShadowMap.length=_,r.pointShadowMatrix.length=_,r.spotShadow.length=v,r.spotShadowMap.length=v,r.spotLightMatrix.length=v+y-b,r.spotLightMap.length=y,r.numSpotLightShadowsWithMaps=b,r.numLightProbes=x,S.sunLength=c,S.directionalLength=d,S.pointLength=f,S.spotLength=p,S.rectAreaLength=m,S.hemiLength=h,S.numSunShadows=l,S.numDirectionalShadows=g,S.numPointShadows=_,S.numSpotShadows=v,S.numSpotMaps=y,S.numLightProbes=x,r.version=cu++)}function c(e,t){let n=0,s=0,c=0,l=0,u=0,d=0,f=t.matrixWorldInverse;for(let t=0,p=e.length;t<p;t++){let p=e[t];if(p.isSunLight){let e=r.sun[n];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),n++}else if(p.isDirectionalLight){let e=r.directional[s];e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),s++}else if(p.isSpotLight){let e=r.spot[l];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),l++}else if(p.isRectAreaLight){let e=r.rectArea[u];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),o.identity(),a.copy(p.matrixWorld),a.premultiply(f),o.extractRotation(a),e.halfWidth.set(p.width*.5,0,0),e.halfHeight.set(0,p.height*.5,0),e.halfWidth.applyMatrix4(o),e.halfHeight.applyMatrix4(o),u++}else if(p.isPointLight){let e=r.point[c];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),c++}else if(p.isHemisphereLight){let e=r.hemi[d];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),d++}}}return{setup:s,setupView:c,state:r}}function du(e){let t=new uu(e),n=[],r=[],i=[];function a(e){u.camera=e,n.length=0,r.length=0,i.length=0}function o(e){e.isLightProbeGrid?i.push(e):n.push(e)}function s(e){r.push(e)}function c(){t.setup(n),i.sort((e,t)=>e.priority-t.priority||e.id-t.id)}function l(e){t.setupView(n,e)}let u={lightsArray:n,shadowsArray:r,lightProbeGridArray:i,camera:null,lights:t,transmissionRenderTarget:{},textureUnits:0};return{init:a,state:u,setupLights:c,setupLightsView:l,pushLight:o,pushShadow:s}}function fu(e){let t=new WeakMap;function n(n,r=0){let i=t.get(n),a;return i===void 0?(a=new du(e),t.set(n,[a])):r>=i.length?(a=new du(e),i.push(a)):a=i[r],a}function r(){t=new WeakMap}return{get:n,dispose:r}}var pu=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,mu=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ).rg;
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ).r;
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( max( 0.0, squared_mean - mean * mean ) );
	gl_FragColor = vec4( mean, std_dev, 0.0, 1.0 );
}`,hu=[new G(1,0,0),new G(-1,0,0),new G(0,1,0),new G(0,-1,0),new G(0,0,1),new G(0,0,-1)],gu=[new G(0,-1,0),new G(0,-1,0),new G(0,0,1),new G(0,0,-1),new G(0,-1,0),new G(0,-1,0)],_u=new qt,vu=new G,yu=new G;function bu(e,t,n){let r=new Ti,i=new W,a=new W,o=new Ht,s=new yo,c=new bo,l={},u=n.maxTextureSize,d={0:1,1:0,2:2},f=new ho({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new W},radius:{value:4}},vertexShader:pu,fragmentShader:mu}),p=f.clone();p.defines.HORIZONTAL_PASS=1;let m=new Tr;m.setAttribute(`position`,new ur(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let g=new Yr(m,f),_=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=1;let y=this.type;this.render=function(t,n,s){if(_.enabled===!1||_.autoUpdate===!1&&_.needsUpdate===!1||t.length===0)return;this.type===2&&(U(`WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead.`),this.type=1);let c=e.getRenderTarget(),l=e.getActiveCubeFace(),d=e.getActiveMipmapLevel(),f=e.state;f.setBlending(0),f.buffers.depth.getReversed()===!0?f.buffers.color.setClear(0,0,0,0):f.buffers.color.setClear(1,1,1,1),f.buffers.depth.setTest(!0),f.setScissorTest(!1);let p=y!==this.type;p&&n.traverse(function(e){e.material&&(Array.isArray(e.material)?e.material.forEach(e=>e.needsUpdate=!0):e.material.needsUpdate=!0)});for(let c=0,l=t.length;c<l;c++){let l=t[c],d=l.shadow;if(d===void 0){U(`WebGLShadowMap:`,l,`has no shadow.`);continue}if(d.autoUpdate===!1&&d.needsUpdate===!1)continue;i.copy(d.mapSize);let m=d.getFrameExtents();i.multiply(m),a.copy(d.mapSize),(i.x>u||i.y>u)&&(i.x>u&&(a.x=Math.floor(u/m.x),i.x=a.x*m.x,d.mapSize.x=a.x),i.y>u&&(a.y=Math.floor(u/m.y),i.y=a.y*m.y,d.mapSize.y=a.y));let g=e.state.buffers.depth.getReversed();if(d.camera._reversedDepth=g,d.map===null||p===!0){if(d.map!==null&&(d.map.depthTexture!==null&&(d.map.depthTexture.dispose(),d.map.depthTexture=null),d.map.dispose()),this.type===3){if(l.isPointLight){U(`WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.`);continue}d.map=new Wt(i.x,i.y,{format:F,type:O,minFilter:v,magFilter:v,generateMipmaps:!1}),d.map.texture.name=l.name+`.shadowMap`,d.map.depthTexture=new Ai(i.x,i.y,D),d.map.depthTexture.name=l.name+`.shadowMapDepth`,d.map.depthTexture.format=re,d.map.depthTexture.compareFunction=null,d.map.depthTexture.minFilter=h,d.map.depthTexture.magFilter=h}else l.isPointLight?(d.map=new Ls(i.x),d.map.depthTexture=new ji(i.x,E)):(d.map=new Wt(i.x,i.y),d.map.depthTexture=new Ai(i.x,i.y,E)),d.map.depthTexture.name=l.name+`.shadowMap`,d.map.depthTexture.format=re,this.type===1?(d.map.depthTexture.compareFunction=g?518:515,d.map.depthTexture.minFilter=v,d.map.depthTexture.magFilter=v):(d.map.depthTexture.compareFunction=null,d.map.depthTexture.minFilter=h,d.map.depthTexture.magFilter=h);d.camera.updateProjectionMatrix()}d.map.isWebGLCubeRenderTarget!==!0&&(d.map.width!==i.x||d.map.height!==i.y)&&d.map.setSize(i.x,i.y);let _=d.map.isWebGLCubeRenderTarget?6:d.getViewportCount();l.isPointLight!==!0&&d.updateMatrices(l,s);let y=d.camera.layers.mask&0xfffffffe?d.camera.layers:s.layers;for(let t=0;t<_;t++){let i=d.getCamera(t);if(l.isPointLight){let e=d.camera,n=d.matrix,r=l.distance||e.far;r!==e.far&&(e.far=r,e.updateProjectionMatrix()),vu.setFromMatrixPosition(l.matrixWorld),e.position.copy(vu),yu.copy(e.position),yu.add(hu[t]),e.up.copy(gu[t]),e.lookAt(yu),e.updateMatrixWorld(),n.makeTranslation(-vu.x,-vu.y,-vu.z),_u.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),d._frustum.setFromProjectionMatrix(_u,e.coordinateSystem,e.reversedDepth)}if(d.map.isWebGLCubeRenderTarget)e.setRenderTarget(d.map,t),e.clear();else{t===0&&(e.setRenderTarget(d.map),e.clear());let n=d.getViewport(t);o.set(a.x*n.x,a.y*n.y,a.x*n.z,a.y*n.w),f.viewport(o)}r=d.getFrustum(t),S(n,s,i,l,y,this.type)}d.isPointLightShadow!==!0&&this.type===3&&b(d,s),d.needsUpdate=!1}y=this.type,_.needsUpdate=!1,e.setRenderTarget(c,l,d)};function b(n,r){let a=t.update(g);f.defines.VSM_SAMPLES!==n.blurSamples&&(f.defines.VSM_SAMPLES=n.blurSamples,p.defines.VSM_SAMPLES=n.blurSamples,f.needsUpdate=!0,p.needsUpdate=!0),n.mapPass===null?n.mapPass=new Wt(i.x,i.y,{format:F,type:O}):(n.mapPass.width!==n.map.width||n.mapPass.height!==n.map.height)&&n.mapPass.setSize(n.map.width,n.map.height),f.uniforms.shadow_pass.value=n.map.depthTexture,f.uniforms.resolution.value.set(n.map.width,n.map.height),f.uniforms.radius.value=n.radius,e.setRenderTarget(n.mapPass),e.clear(),e.renderBufferDirect(r,null,a,f,g,null),p.uniforms.shadow_pass.value=n.mapPass.texture,p.uniforms.resolution.value.set(n.map.width,n.map.height),p.uniforms.radius.value=n.radius,e.setRenderTarget(n.map),e.clear(),e.renderBufferDirect(r,null,a,p,g,null)}function x(t,n,r,i){let a=null,o=r.isPointLight===!0?t.customDistanceMaterial:t.customDepthMaterial;if(o!==void 0)a=o;else if(a=r.isPointLight===!0?c:s,e.localClippingEnabled&&n.clipShadows===!0&&Array.isArray(n.clippingPlanes)&&n.clippingPlanes.length!==0||n.displacementMap&&n.displacementScale!==0||n.alphaMap&&n.alphaTest>0||n.map&&n.alphaTest>0||n.alphaToCoverage===!0){let e=a.uuid,t=n.uuid,r=l[e];r===void 0&&(r={},l[e]=r);let i=r[t];i===void 0&&(i=a.clone(),r[t]=i,n.addEventListener(`dispose`,C)),a=i}if(a.visible=n.visible,a.wireframe=n.wireframe,i===3?a.side=n.shadowSide===null?n.side:n.shadowSide:a.side=n.shadowSide===null?d[n.side]:n.shadowSide,a.alphaMap=n.alphaMap,a.alphaTest=n.alphaToCoverage===!0?.5:n.alphaTest,a.map=n.map,a.clipShadows=n.clipShadows,a.clippingPlanes=n.clippingPlanes,a.clipIntersection=n.clipIntersection,a.displacementMap=n.displacementMap,a.displacementScale=n.displacementScale,a.displacementBias=n.displacementBias,a.wireframeLinewidth=n.wireframeLinewidth,a.linewidth=n.linewidth,r.isPointLight===!0&&a.isMeshDistanceMaterial===!0){let t=e.properties.get(a);t.light=r}return a}function S(n,i,a,o,s,c){if(n.visible===!1)return;if(n.layers.test(s)&&(n.isMesh||n.isLine||n.isPoints)&&(n.castShadow||n.receiveShadow&&c===3)&&(!n.frustumCulled||n.intersectsFrustum(r))){n.modelViewMatrix.multiplyMatrices(a.matrixWorldInverse,n.matrixWorld);let r=t.update(n),s=n.material;if(Array.isArray(s)){let t=r.groups;for(let l=0,u=t.length;l<u;l++){let u=t[l],d=s[u.materialIndex];if(d&&d.visible){let t=x(n,d,o,c);n.onBeforeShadow(e,n,i,a,r,t,u),e.renderBufferDirect(a,null,r,t,n,u),n.onAfterShadow(e,n,i,a,r,t,u)}}}else if(s.visible){let t=x(n,s,o,c);n.onBeforeShadow(e,n,i,a,r,t,null),e.renderBufferDirect(a,null,r,t,n,null),n.onAfterShadow(e,n,i,a,r,t,null)}}let l=n.children;for(let e=0,t=l.length;e<t;e++)S(l[e],i,a,o,s,c)}function C(e){e.target.removeEventListener(`dispose`,C);for(let t in l){let n=l[t],r=e.target.uuid;r in n&&(n[r].dispose(),delete n[r])}}}function xu(e,t){function n(){let t=!1,n=new Ht,r=null,i=new Ht(0,0,0,0);return{setMask:function(n){r!==n&&!t&&(e.colorMask(n,n,n,n),r=n)},setLocked:function(e){t=e},setClear:function(t,r,a,o,s){s===!0&&(t*=o,r*=o,a*=o),n.set(t,r,a,o),i.equals(n)===!1&&(e.clearColor(t,r,a,o),i.copy(n))},reset:function(){t=!1,r=null,i.set(-1,0,0,0)}}}function r(){let n=!1,r=!1,i=null,a=null,o=null;return{setReversed:function(e){if(r!==e){let n=t.get(`EXT_clip_control`);e?n.clipControlEXT(n.LOWER_LEFT_EXT,n.ZERO_TO_ONE_EXT):n.clipControlEXT(n.LOWER_LEFT_EXT,n.NEGATIVE_ONE_TO_ONE_EXT),r=e;let i=o;o=null,this.setClear(i)}},getReversed:function(){return r},setTest:function(t){t?I(e.DEPTH_TEST):ce(e.DEPTH_TEST)},setMask:function(t){i!==t&&!n&&(e.depthMask(t),i=t)},setFunc:function(t){if(r&&(t=ut[t]),a!==t){switch(t){case 0:e.depthFunc(e.NEVER);break;case 1:e.depthFunc(e.ALWAYS);break;case 2:e.depthFunc(e.LESS);break;case 3:e.depthFunc(e.LEQUAL);break;case 4:e.depthFunc(e.EQUAL);break;case 5:e.depthFunc(e.GEQUAL);break;case 6:e.depthFunc(e.GREATER);break;case 7:e.depthFunc(e.NOTEQUAL);break;default:e.depthFunc(e.LEQUAL)}a=t}},setLocked:function(e){n=e},setClear:function(t){o!==t&&(o=t,r&&(t=1-t),e.clearDepth(t))},reset:function(){n=!1,i=null,a=null,o=null,r=!1}}}function i(){let t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null;return{setTest:function(n){t||(n?I(e.STENCIL_TEST):ce(e.STENCIL_TEST))},setMask:function(r){n!==r&&!t&&(e.stencilMask(r),n=r)},setFunc:function(t,n,o){(r!==t||i!==n||a!==o)&&(e.stencilFunc(t,n,o),r=t,i=n,a=o)},setOp:function(t,n,r){(o!==t||s!==n||c!==r)&&(e.stencilOp(t,n,r),o=t,s=n,c=r)},setLocked:function(e){t=e},setClear:function(t){l!==t&&(e.clearStencil(t),l=t)},reset:function(){t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null}}}let a=new n,o=new r,s=new i,c={},l=new WeakMap,u={},d={},f={},p=new WeakMap,m=[],h=null,g=!1,_=null,v=null,y=null,b=null,x=null,S=null,C=null,w=new K(0,0,0),T=0,E=!1,D=null,O=null,k=null,A=null,ee=null,te=e.getParameter(e.MAX_COMBINED_TEXTURE_IMAGE_UNITS),j=!1,ne=0,M=e.getParameter(e.VERSION);M.indexOf(`WebGL`)===-1?M.indexOf(`OpenGL ES`)!==-1&&(ne=parseFloat(/^OpenGL ES (\d)/.exec(M)[1]),j=ne>=2):(ne=parseFloat(/^WebGL (\d)/.exec(M)[1]),j=ne>=1);let N=null,re={},ie=e.getParameter(e.SCISSOR_BOX),P=e.getParameter(e.VIEWPORT),ae=new Ht().fromArray(ie),F=new Ht().fromArray(P);function oe(t,n,r,i){let a=new Uint8Array(4),o=e.createTexture();e.bindTexture(t,o),e.texParameteri(t,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(t,e.TEXTURE_MAG_FILTER,e.NEAREST);for(let o=0;o<r;o++)t===e.TEXTURE_3D||t===e.TEXTURE_2D_ARRAY?e.texImage3D(n,0,e.RGBA,1,1,i,0,e.RGBA,e.UNSIGNED_BYTE,a):e.texImage2D(n+o,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,a);return o}let se={};se[e.TEXTURE_2D]=oe(e.TEXTURE_2D,e.TEXTURE_2D,1),se[e.TEXTURE_CUBE_MAP]=oe(e.TEXTURE_CUBE_MAP,e.TEXTURE_CUBE_MAP_POSITIVE_X,6),se[e.TEXTURE_2D_ARRAY]=oe(e.TEXTURE_2D_ARRAY,e.TEXTURE_2D_ARRAY,1,1),se[e.TEXTURE_3D]=oe(e.TEXTURE_3D,e.TEXTURE_3D,1,1),a.setClear(0,0,0,1),o.setClear(1),s.setClear(0),I(e.DEPTH_TEST),o.setFunc(3),he(!1),ge(1),I(e.CULL_FACE),L(0);function I(t){u[t]!==!0&&(e.enable(t),u[t]=!0)}function ce(t){u[t]!==!1&&(e.disable(t),u[t]=!1)}function le(t,n){return f[t]!==n&&(e.bindFramebuffer(t,n),f[t]=n,t===e.DRAW_FRAMEBUFFER&&(f[e.FRAMEBUFFER]=n),t===e.FRAMEBUFFER&&(f[e.DRAW_FRAMEBUFFER]=n),!0)}function ue(t,n){let r=m,i=!1;if(t){r=p.get(n),r===void 0&&(r=[],p.set(n,r));let a=t.textures;if(r.length!==a.length||r[0]!==e.COLOR_ATTACHMENT0){for(let t=0,n=a.length;t<n;t++)r[t]=e.COLOR_ATTACHMENT0+t;r.length=a.length,i=!0}}else r[0]!==e.BACK&&(r[0]=e.BACK,i=!0);i&&e.drawBuffers(r)}function de(t){return h!==t&&(e.useProgram(t),h=t,!0)}let fe={100:e.FUNC_ADD,101:e.FUNC_SUBTRACT,102:e.FUNC_REVERSE_SUBTRACT};fe[103]=e.MIN,fe[104]=e.MAX;let pe={200:e.ZERO,201:e.ONE,202:e.SRC_COLOR,204:e.SRC_ALPHA,210:e.SRC_ALPHA_SATURATE,208:e.DST_COLOR,206:e.DST_ALPHA,203:e.ONE_MINUS_SRC_COLOR,205:e.ONE_MINUS_SRC_ALPHA,209:e.ONE_MINUS_DST_COLOR,207:e.ONE_MINUS_DST_ALPHA,211:e.CONSTANT_COLOR,212:e.ONE_MINUS_CONSTANT_COLOR,213:e.CONSTANT_ALPHA,214:e.ONE_MINUS_CONSTANT_ALPHA};function L(t,n,r,i,a,o,s,c,l,u){if(t===0)g===!0&&(ce(e.BLEND),g=!1);else if(g===!1&&(I(e.BLEND),g=!0),t!==5){if(t!==_||u!==E){if((v!==100||x!==100)&&(e.blendEquation(e.FUNC_ADD),v=100,x=100),u)switch(t){case 1:e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFunc(e.ONE,e.ONE);break;case 3:e.blendFuncSeparate(e.ZERO,e.ONE_MINUS_SRC_COLOR,e.ZERO,e.ONE);break;case 4:e.blendFuncSeparate(e.DST_COLOR,e.ONE_MINUS_SRC_ALPHA,e.ZERO,e.ONE);break;default:st(`WebGLState: Invalid blending: `,t)}else switch(t){case 1:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE,e.ONE,e.ONE);break;case 3:st(`WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true`);break;case 4:st(`WebGLState: MultiplyBlending requires material.premultipliedAlpha = true`);break;default:st(`WebGLState: Invalid blending: `,t)}y=null,b=null,S=null,C=null,w.set(0,0,0),T=0,_=t,E=u}}else a=a||n,o=o||r,s=s||i,(n!==v||a!==x)&&(e.blendEquationSeparate(fe[n],fe[a]),v=n,x=a),(r!==y||i!==b||o!==S||s!==C)&&(e.blendFuncSeparate(pe[r],pe[i],pe[o],pe[s]),y=r,b=i,S=o,C=s),(c.equals(w)===!1||l!==T)&&(e.blendColor(c.r,c.g,c.b,l),w.copy(c),T=l),_=t,E=!1}function me(t,n){t.side===2?ce(e.CULL_FACE):I(e.CULL_FACE);let r=t.side===1;n&&(r=!r),he(r),t.blending===1&&t.transparent===!1?L(0):L(t.blending,t.blendEquation,t.blendSrc,t.blendDst,t.blendEquationAlpha,t.blendSrcAlpha,t.blendDstAlpha,t.blendColor,t.blendAlpha,t.premultipliedAlpha),o.setFunc(t.depthFunc),o.setTest(t.depthTest),o.setMask(t.depthWrite),a.setMask(t.colorWrite);let i=t.stencilWrite;s.setTest(i),i&&(s.setMask(t.stencilWriteMask),s.setFunc(t.stencilFunc,t.stencilRef,t.stencilFuncMask),s.setOp(t.stencilFail,t.stencilZFail,t.stencilZPass)),_e(t.polygonOffset,t.polygonOffsetFactor,t.polygonOffsetUnits),t.alphaToCoverage===!0?I(e.SAMPLE_ALPHA_TO_COVERAGE):ce(e.SAMPLE_ALPHA_TO_COVERAGE)}function he(t){D!==t&&(t?e.frontFace(e.CW):e.frontFace(e.CCW),D=t)}function ge(t){t===0?ce(e.CULL_FACE):(I(e.CULL_FACE),t!==O&&(t===1?e.cullFace(e.BACK):t===2?e.cullFace(e.FRONT):e.cullFace(e.FRONT_AND_BACK))),O=t}function R(t){t!==k&&(j&&e.lineWidth(t),k=t)}function _e(t,n,r){t?(I(e.POLYGON_OFFSET_FILL),(A!==n||ee!==r)&&(A=n,ee=r,o.getReversed()&&(n=-n,r=-r),e.polygonOffset(n,r))):ce(e.POLYGON_OFFSET_FILL)}function z(t){t?I(e.SCISSOR_TEST):ce(e.SCISSOR_TEST)}function ve(t){t===void 0&&(t=e.TEXTURE0+te-1),N!==t&&(e.activeTexture(t),N=t)}function ye(t,n,r){r===void 0&&(r=N===null?e.TEXTURE0+te-1:N);let i=re[r];i===void 0&&(i={type:void 0,texture:void 0},re[r]=i),(i.type!==t||i.texture!==n)&&(N!==r&&(e.activeTexture(r),N=r),e.bindTexture(t,n||se[t]),i.type=t,i.texture=n)}function be(){let t=re[N];t!==void 0&&t.type!==void 0&&(e.bindTexture(t.type,null),t.type=void 0,t.texture=void 0)}function xe(){try{e.compressedTexImage2D(...arguments)}catch(e){st(`WebGLState:`,e)}}function Se(){try{e.compressedTexImage3D(...arguments)}catch(e){st(`WebGLState:`,e)}}function Ce(){try{e.texSubImage2D(...arguments)}catch(e){st(`WebGLState:`,e)}}function B(){try{e.texSubImage3D(...arguments)}catch(e){st(`WebGLState:`,e)}}function we(){try{e.compressedTexSubImage2D(...arguments)}catch(e){st(`WebGLState:`,e)}}function Te(){try{e.compressedTexSubImage3D(...arguments)}catch(e){st(`WebGLState:`,e)}}function Ee(){try{e.texStorage2D(...arguments)}catch(e){st(`WebGLState:`,e)}}function De(){try{e.texStorage3D(...arguments)}catch(e){st(`WebGLState:`,e)}}function Oe(){try{e.texImage2D(...arguments)}catch(e){st(`WebGLState:`,e)}}function V(){try{e.texImage3D(...arguments)}catch(e){st(`WebGLState:`,e)}}function ke(t){return d[t]===void 0?e.getParameter(t):d[t]}function Ae(t,n){d[t]!==n&&(e.pixelStorei(t,n),d[t]=n)}function je(t){ae.equals(t)===!1&&(e.scissor(t.x,t.y,t.z,t.w),ae.copy(t))}function H(t){F.equals(t)===!1&&(e.viewport(t.x,t.y,t.z,t.w),F.copy(t))}function Me(t,n){let r=l.get(n);r===void 0&&(r=new WeakMap,l.set(n,r));let i=r.get(t);i===void 0&&(i=e.getUniformBlockIndex(n,t.name),e.uniformBlockBinding(n,i,i),r.set(t,i))}function Ne(t,n,r){let i=l.get(n).get(t);c[i]!==r&&(e.bindBufferBase(e.UNIFORM_BUFFER,i,r),c[i]=r)}function Pe(){e.disable(e.BLEND),e.disable(e.CULL_FACE),e.disable(e.DEPTH_TEST),e.disable(e.POLYGON_OFFSET_FILL),e.disable(e.SCISSOR_TEST),e.disable(e.STENCIL_TEST),e.disable(e.SAMPLE_ALPHA_TO_COVERAGE),e.blendEquation(e.FUNC_ADD),e.blendFunc(e.ONE,e.ZERO),e.blendFuncSeparate(e.ONE,e.ZERO,e.ONE,e.ZERO),e.blendColor(0,0,0,0),e.colorMask(!0,!0,!0,!0),e.clearColor(0,0,0,0),e.depthMask(!0),e.depthFunc(e.LESS),o.setReversed(!1),e.clearDepth(1),e.stencilMask(0xffffffff),e.stencilFunc(e.ALWAYS,0,0xffffffff),e.stencilOp(e.KEEP,e.KEEP,e.KEEP),e.clearStencil(0),e.cullFace(e.BACK),e.frontFace(e.CCW),e.polygonOffset(0,0),e.activeTexture(e.TEXTURE0),e.bindFramebuffer(e.FRAMEBUFFER,null),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),e.bindFramebuffer(e.READ_FRAMEBUFFER,null),e.useProgram(null),e.lineWidth(1),e.scissor(0,0,e.canvas.width,e.canvas.height),e.viewport(0,0,e.canvas.width,e.canvas.height),e.pixelStorei(e.PACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.BROWSER_DEFAULT_WEBGL),e.pixelStorei(e.PACK_ROW_LENGTH,0),e.pixelStorei(e.PACK_SKIP_PIXELS,0),e.pixelStorei(e.PACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_ROW_LENGTH,0),e.pixelStorei(e.UNPACK_IMAGE_HEIGHT,0),e.pixelStorei(e.UNPACK_SKIP_PIXELS,0),e.pixelStorei(e.UNPACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_SKIP_IMAGES,0),u={},d={},N=null,re={},f={},c={},p=new WeakMap,m=[],h=null,g=!1,_=null,v=null,y=null,b=null,x=null,S=null,C=null,w=new K(0,0,0),T=0,E=!1,D=null,O=null,k=null,A=null,ee=null,ae.set(0,0,e.canvas.width,e.canvas.height),F.set(0,0,e.canvas.width,e.canvas.height),a.reset(),o.reset(),s.reset()}return{buffers:{color:a,depth:o,stencil:s},enable:I,disable:ce,bindFramebuffer:le,drawBuffers:ue,useProgram:de,setBlending:L,setMaterial:me,setFlipSided:he,setCullFace:ge,setLineWidth:R,setPolygonOffset:_e,setScissorTest:z,activeTexture:ve,bindTexture:ye,unbindTexture:be,compressedTexImage2D:xe,compressedTexImage3D:Se,texImage2D:Oe,texImage3D:V,pixelStorei:Ae,getParameter:ke,updateUBOMapping:Me,uniformBlockBinding:Ne,texStorage2D:Ee,texStorage3D:De,texSubImage2D:Ce,texSubImage3D:B,compressedTexSubImage2D:we,compressedTexSubImage3D:Te,scissor:je,viewport:H,reset:Pe}}function Su(e,t,n,r,i,a,o){let s=t.has(`WEBGL_multisampled_render_to_texture`)?t.get(`WEBGL_multisampled_render_to_texture`):null,c=typeof navigator>`u`?!1:/OculusBrowser/g.test(navigator.userAgent),l=new W,u=new WeakMap,d=new Set,x,S=new WeakMap,C=new Set,w=new FinalizationRegistry(e=>C.delete(e)),T=!1;try{T=typeof OffscreenCanvas<`u`&&new OffscreenCanvas(1,1).getContext(`2d`)!==null}catch{}function E(e,t){return T?new OffscreenCanvas(e,t):nt(`canvas`)}function D(e,t,n){let r=1,i=Te(e);if((i.width>n||i.height>n)&&(r=n/Math.max(i.width,i.height)),r<1){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap||typeof VideoFrame<`u`&&e instanceof VideoFrame){let n=Math.floor(r*i.width),a=Math.floor(r*i.height);x===void 0&&(x=E(n,a));let o=t?E(n,a):x;return o.width=n,o.height=a,o.getContext(`2d`).drawImage(e,0,0,n,a),U(`WebGLRenderer: Texture has been resized from (`+i.width+`x`+i.height+`) to (`+n+`x`+a+`).`),o}return`data`in e&&U(`WebGLRenderer: Image in DataTexture is too big (`+i.width+`x`+i.height+`).`),e}return e}function O(e){return e.generateMipmaps}function k(t){e.generateMipmap(t)}function A(t){return t.isWebGLCubeRenderTarget?e.TEXTURE_CUBE_MAP:t.isWebGL3DRenderTarget?e.TEXTURE_3D:t.isWebGLArrayRenderTarget||t.isCompressedArrayTexture?e.TEXTURE_2D_ARRAY:e.TEXTURE_2D}function ee(n,r,i,a,o,s=!1){if(n!==null){if(e[n]!==void 0)return e[n];U(`WebGLRenderer: Attempt to use non-existing WebGL internal format '`+n+`'`)}let c;a&&(c=t.get(`EXT_texture_norm16`),c||U(`WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension`));let l=r;if(r===e.RED&&(i===e.FLOAT&&(l=e.R32F),i===e.HALF_FLOAT&&(l=e.R16F),i===e.UNSIGNED_BYTE&&(l=e.R8),i===e.UNSIGNED_SHORT&&c&&(l=c.R16_EXT),i===e.SHORT&&c&&(l=c.R16_SNORM_EXT)),r===e.RED_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.R8UI),i===e.UNSIGNED_SHORT&&(l=e.R16UI),i===e.UNSIGNED_INT&&(l=e.R32UI),i===e.BYTE&&(l=e.R8I),i===e.SHORT&&(l=e.R16I),i===e.INT&&(l=e.R32I)),r===e.RG&&(i===e.FLOAT&&(l=e.RG32F),i===e.HALF_FLOAT&&(l=e.RG16F),i===e.UNSIGNED_BYTE&&(l=e.RG8),i===e.UNSIGNED_SHORT&&c&&(l=c.RG16_EXT),i===e.SHORT&&c&&(l=c.RG16_SNORM_EXT)),r===e.RG_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RG8UI),i===e.UNSIGNED_SHORT&&(l=e.RG16UI),i===e.UNSIGNED_INT&&(l=e.RG32UI),i===e.BYTE&&(l=e.RG8I),i===e.SHORT&&(l=e.RG16I),i===e.INT&&(l=e.RG32I)),r===e.RGB_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RGB8UI),i===e.UNSIGNED_SHORT&&(l=e.RGB16UI),i===e.UNSIGNED_INT&&(l=e.RGB32UI),i===e.BYTE&&(l=e.RGB8I),i===e.SHORT&&(l=e.RGB16I),i===e.INT&&(l=e.RGB32I)),r===e.RGBA_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RGBA8UI),i===e.UNSIGNED_SHORT&&(l=e.RGBA16UI),i===e.UNSIGNED_INT&&(l=e.RGBA32UI),i===e.BYTE&&(l=e.RGBA8I),i===e.SHORT&&(l=e.RGBA16I),i===e.INT&&(l=e.RGBA32I)),r===e.RGB&&(i===e.UNSIGNED_SHORT&&c&&(l=c.RGB16_EXT),i===e.SHORT&&c&&(l=c.RGB16_SNORM_EXT),i===e.UNSIGNED_INT_5_9_9_9_REV&&(l=e.RGB9_E5),i===e.UNSIGNED_INT_10F_11F_11F_REV&&(l=e.R11F_G11F_B10F)),r===e.RGBA){let t=s?qe:jt.getTransfer(o);i===e.FLOAT&&(l=e.RGBA32F),i===e.HALF_FLOAT&&(l=e.RGBA16F),i===e.UNSIGNED_BYTE&&(l=t===`srgb`?e.SRGB8_ALPHA8:e.RGBA8),i===e.UNSIGNED_SHORT&&c&&(l=c.RGBA16_EXT),i===e.SHORT&&c&&(l=c.RGBA16_SNORM_EXT),i===e.UNSIGNED_SHORT_4_4_4_4&&(l=e.RGBA4),i===e.UNSIGNED_SHORT_5_5_5_1&&(l=e.RGB5_A1)}return(l===e.R16F||l===e.R32F||l===e.RG16F||l===e.RG32F||l===e.RGBA16F||l===e.RGBA32F)&&t.get(`EXT_color_buffer_float`),l}function te(t,n){let r;return t?n===null||n===1014||n===1020?r=e.DEPTH24_STENCIL8:n===1015?r=e.DEPTH32F_STENCIL8:n===1012&&(r=e.DEPTH24_STENCIL8,U(`DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.`)):n===null||n===1014||n===1020?r=e.DEPTH_COMPONENT24:n===1015?r=e.DEPTH_COMPONENT32F:n===1012&&(r=e.DEPTH_COMPONENT16),r}function j(e,t){return O(e)===!0||e.isFramebufferTexture&&e.minFilter!==1003&&e.minFilter!==1006?Math.log2(Math.max(t.width,t.height))+1:e.mipmaps.length>0?e.mipmaps.length:e.isCompressedTexture&&Array.isArray(e.image)?t.mipmaps.length:1}function ne(e){let t=new WeakRef(e);r.get(e).__ref=t,C.add(t),w.register(e,t,t)}function M(e){let t=r.get(e).__ref;t!==void 0&&(C.delete(t),w.unregister(t))}function N(e){P(e.target)}function re(e){ae(e.target)}function P(e){e.removeEventListener(`dispose`,N),M(e),F(e),e.isVideoTexture&&u.delete(e),e.isHTMLTexture&&d.delete(e)}function ae(e){e.removeEventListener(`dispose`,re),M(e),se(e)}function F(e){let t=r.get(e);if(t.__webglInit===void 0)return;let n=e.source,i=S.get(n);if(i){let r=i[t.__cacheKey];r.usedTimes--,r.usedTimes===0&&oe(e),Object.keys(i).length===0&&S.delete(n)}r.remove(e)}function oe(t){let n=r.get(t);e.deleteTexture(n.__webglTexture);let i=t.source,a=S.get(i);delete a[n.__cacheKey],o.memory.textures--}function se(t){let n=r.get(t);n.__depthDisposeCallback&&n.__depthDisposeCallback();let i=t.depthTexture;if(i&&i.renderTarget===t&&P(i),t.isWebGLCubeRenderTarget)for(let t=0;t<6;t++){if(Array.isArray(n.__webglFramebuffer[t]))for(let r=0;r<n.__webglFramebuffer[t].length;r++)e.deleteFramebuffer(n.__webglFramebuffer[t][r]);else e.deleteFramebuffer(n.__webglFramebuffer[t]);n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer[t])}else{if(Array.isArray(n.__webglFramebuffer))for(let t=0;t<n.__webglFramebuffer.length;t++)e.deleteFramebuffer(n.__webglFramebuffer[t]);else e.deleteFramebuffer(n.__webglFramebuffer);if(n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer),n.__webglMultisampledFramebuffer&&e.deleteFramebuffer(n.__webglMultisampledFramebuffer),n.__webglColorRenderbuffer)for(let t=0;t<n.__webglColorRenderbuffer.length;t++)n.__webglColorRenderbuffer[t]&&e.deleteRenderbuffer(n.__webglColorRenderbuffer[t]);n.__webglDepthRenderbuffer&&e.deleteRenderbuffer(n.__webglDepthRenderbuffer)}let a=t.textures;for(let t=0,n=a.length;t<n;t++){let n=r.get(a[t]);n.__webglTexture&&(e.deleteTexture(n.__webglTexture),o.memory.textures--),r.remove(a[t])}r.remove(t)}let I=0;function ce(e){let t=[];return t.push(e.wrapS),t.push(e.wrapT),t.push(e.wrapR||0),t.push(e.magFilter),t.push(e.minFilter),t.push(e.anisotropy),t.push(e.internalFormat),t.push(e.format),t.push(e.type),t.push(e.generateMipmaps),t.push(e.mipmapsAutoUpdate),t.push(e.premultiplyAlpha),t.push(e.flipY),t.push(e.unpackAlignment),t.push(e.colorSpace),t.join()}function le(t,i){let a=r.get(t);if(t.isVideoTexture&&B(t),t.isRenderTargetTexture===!1&&t.isExternalTexture!==!0&&t.version>0&&a.__version!==t.version){let e=t.image;if(e===null)U(`WebGLRenderer: Texture marked for update but no image data found.`);else if(e.complete===!1)U(`WebGLRenderer: Texture marked for update but image is incomplete`);else{R(a,t,i);return}}else t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null);n.bindTexture(e.TEXTURE_2D,a.__webglTexture,e.TEXTURE0+i)}function ue(t,i){let a=r.get(t);t.version>0&&a.__version!==t.version?_e(a,t,i):n.bindTexture(e.TEXTURE_CUBE_MAP,a.__webglTexture,e.TEXTURE0+i)}let de={[f]:e.REPEAT,[p]:e.CLAMP_TO_EDGE,[m]:e.MIRRORED_REPEAT},fe={[h]:e.NEAREST,[g]:e.NEAREST_MIPMAP_NEAREST,[_]:e.NEAREST_MIPMAP_LINEAR,[v]:e.LINEAR,[y]:e.LINEAR_MIPMAP_NEAREST,[b]:e.LINEAR_MIPMAP_LINEAR},pe={512:e.NEVER,519:e.ALWAYS,513:e.LESS,515:e.LEQUAL,514:e.EQUAL,518:e.GEQUAL,516:e.GREATER,517:e.NOTEQUAL};function L(n,a){if(a.type===1015&&t.has(`OES_texture_float_linear`)===!1&&(a.magFilter===1006||a.magFilter===1007||a.magFilter===1005||a.magFilter===1008||a.minFilter===1006||a.minFilter===1007||a.minFilter===1005||a.minFilter===1008)&&U(`WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device.`),e.texParameteri(n,e.TEXTURE_WRAP_S,de[a.wrapS]),e.texParameteri(n,e.TEXTURE_WRAP_T,de[a.wrapT]),(n===e.TEXTURE_3D||n===e.TEXTURE_2D_ARRAY)&&e.texParameteri(n,e.TEXTURE_WRAP_R,de[a.wrapR]),e.texParameteri(n,e.TEXTURE_MAG_FILTER,fe[a.magFilter]),e.texParameteri(n,e.TEXTURE_MIN_FILTER,fe[a.minFilter]),a.compareFunction&&(e.texParameteri(n,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(n,e.TEXTURE_COMPARE_FUNC,pe[a.compareFunction])),t.has(`EXT_texture_filter_anisotropic`)===!0){if(a.magFilter===1003||a.minFilter!==1005&&a.minFilter!==1008||a.type===1015&&t.has(`OES_texture_float_linear`)===!1)return;if(a.anisotropy>1||r.get(a).__currentAnisotropy){let o=t.get(`EXT_texture_filter_anisotropic`);e.texParameterf(n,o.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(a.anisotropy,i.getMaxAnisotropy())),r.get(a).__currentAnisotropy=a.anisotropy}}}function me(t,n){let r=!1;t.__webglInit===void 0&&(t.__webglInit=!0,n.addEventListener(`dispose`,N),ne(n));let i=n.source,a=S.get(i);a===void 0&&(a={},S.set(i,a));let s=ce(n);if(s!==t.__cacheKey){a[s]===void 0&&(a[s]={texture:e.createTexture(),usedTimes:0},o.memory.textures++,r=!0),a[s].usedTimes++;let i=a[t.__cacheKey];i!==void 0&&(a[t.__cacheKey].usedTimes--,i.usedTimes===0&&oe(n)),t.__cacheKey=s,t.__webglTexture=a[s].texture}return r}function he(e,t,n){return Math.floor(Math.floor(e/n)/t)}function ge(t,r,i,a){let o=t.updateRanges;if(o.length===0)n.texSubImage2D(e.TEXTURE_2D,0,0,0,r.width,r.height,i,a,r.data);else{o.sort((e,t)=>e.start-t.start);let s=0;for(let e=1;e<o.length;e++){let t=o[s],n=o[e],i=t.start+t.count,a=he(n.start,r.width,4),c=he(t.start,r.width,4);n.start<=i+1&&a===c&&he(n.start+n.count-1,r.width,4)===a?t.count=Math.max(t.count,n.start+n.count-t.start):(++s,o[s]=n)}o.length=s+1;let c=n.getParameter(e.UNPACK_ROW_LENGTH),l=n.getParameter(e.UNPACK_SKIP_PIXELS),u=n.getParameter(e.UNPACK_SKIP_ROWS);n.pixelStorei(e.UNPACK_ROW_LENGTH,r.width);for(let t=0,s=o.length;t<s;t++){let s=o[t],c=Math.floor(s.start/4),l=Math.ceil(s.count/4),u=c%r.width,d=Math.floor(c/r.width),f=l;n.pixelStorei(e.UNPACK_SKIP_PIXELS,u),n.pixelStorei(e.UNPACK_SKIP_ROWS,d),n.texSubImage2D(e.TEXTURE_2D,0,u,d,f,1,i,a,r.data)}t.clearUpdateRanges(),n.pixelStorei(e.UNPACK_ROW_LENGTH,c),n.pixelStorei(e.UNPACK_SKIP_PIXELS,l),n.pixelStorei(e.UNPACK_SKIP_ROWS,u)}}function R(t,o,s){let c=e.TEXTURE_2D;(o.isDataArrayTexture||o.isCompressedArrayTexture)&&(c=e.TEXTURE_2D_ARRAY),o.isData3DTexture&&(c=e.TEXTURE_3D);let l=me(t,o),u=o.source;n.bindTexture(c,t.__webglTexture,e.TEXTURE0+s);let f=r.get(u);if(u.version!==f.__version||l===!0){if(n.activeTexture(e.TEXTURE0+s),!(typeof ImageBitmap<`u`&&o.image instanceof ImageBitmap)){let t=jt.getPrimaries(jt.workingColorSpace),r=o.colorSpace===``?null:jt.getPrimaries(o.colorSpace),i=o.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,o.flipY),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,o.premultiplyAlpha),n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,i)}n.pixelStorei(e.UNPACK_ALIGNMENT,o.unpackAlignment);let t=D(o.image,!1,i.maxTextureSize);t=we(o,t);let r=a.convert(o.format,o.colorSpace),p=a.convert(o.type),m=ee(o.internalFormat,r,p,o.normalized,o.colorSpace,o.isVideoTexture);L(c,o);let h,g=o.mipmaps,_=o.isVideoTexture!==!0,v=f.__version===void 0||l===!0,y=u.dataReady,b=j(o,t);if(o.isDepthTexture)m=te(o.format===ie,o.type),v&&(_?n.texStorage2D(e.TEXTURE_2D,1,m,t.width,t.height):n.texImage2D(e.TEXTURE_2D,0,m,t.width,t.height,0,r,p,null));else if(o.isDataTexture){if(g.length>0){_&&v&&n.texStorage2D(e.TEXTURE_2D,b,m,g[0].width,g[0].height);for(let t=0,i=g.length;t<i;t++)h=g[t],_?y&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,p,h.data):n.texImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,r,p,h.data);o.generateMipmaps=!1}else _?(v&&n.texStorage2D(e.TEXTURE_2D,b,m,t.width,t.height),y&&ge(o,t,r,p)):n.texImage2D(e.TEXTURE_2D,0,m,t.width,t.height,0,r,p,t.data)}else if(o.isCompressedTexture){if(o.isCompressedArrayTexture){_&&v&&n.texStorage3D(e.TEXTURE_2D_ARRAY,b,m,g[0].width,g[0].height,t.depth);for(let i=0,a=g.length;i<a;i++)if(h=g[i],o.format!==1023){if(r!==null){if(_){if(y){if(o.layerUpdates.size>0){let t=Cs(h.width,h.height,o.format,o.type);for(let a of o.layerUpdates){let o=h.data.subarray(a*t/h.data.BYTES_PER_ELEMENT,(a+1)*t/h.data.BYTES_PER_ELEMENT);n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,a,h.width,h.height,1,r,o)}}else n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,0,h.width,h.height,t.depth,r,h.data)}}else n.compressedTexImage3D(e.TEXTURE_2D_ARRAY,i,m,h.width,h.height,t.depth,0,h.data,0,0)}else U(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`)}else _?y&&n.texSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,0,h.width,h.height,t.depth,r,p,h.data):n.texImage3D(e.TEXTURE_2D_ARRAY,i,m,h.width,h.height,t.depth,0,r,p,h.data);o.layerUpdates.size>0&&o.clearLayerUpdates()}else{_&&v&&n.texStorage2D(e.TEXTURE_2D,b,m,g[0].width,g[0].height);for(let t=0,i=g.length;t<i;t++)h=g[t],o.format===1023?_?y&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,p,h.data):n.texImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,r,p,h.data):r===null?U(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`):_?y&&n.compressedTexSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,h.data):n.compressedTexImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,h.data)}}else if(o.isDataArrayTexture){if(_){if(v&&n.texStorage3D(e.TEXTURE_2D_ARRAY,b,m,t.width,t.height,t.depth),y){if(o.layerUpdates.size>0){let i=Cs(t.width,t.height,o.format,o.type);for(let a of o.layerUpdates){let o=t.data.subarray(a*i/t.data.BYTES_PER_ELEMENT,(a+1)*i/t.data.BYTES_PER_ELEMENT);n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,a,t.width,t.height,1,r,p,o)}o.clearLayerUpdates()}else n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,0,t.width,t.height,t.depth,r,p,t.data)}}else n.texImage3D(e.TEXTURE_2D_ARRAY,0,m,t.width,t.height,t.depth,0,r,p,t.data)}else if(o.isData3DTexture)_?(v&&n.texStorage3D(e.TEXTURE_3D,b,m,t.width,t.height,t.depth),y&&n.texSubImage3D(e.TEXTURE_3D,0,0,0,0,t.width,t.height,t.depth,r,p,t.data)):n.texImage3D(e.TEXTURE_3D,0,m,t.width,t.height,t.depth,0,r,p,t.data);else if(o.isFramebufferTexture){if(v){if(_)n.texStorage2D(e.TEXTURE_2D,b,m,t.width,t.height);else{let i=t.width,a=t.height;for(let t=0;t<b;t++)n.texImage2D(e.TEXTURE_2D,t,m,i,a,0,r,p,null),i>>=1,a>>=1}}}else if(o.isHTMLTexture){if(`texElementImage2D`in e){let n=e.canvas;if(n.hasAttribute(`layoutsubtree`)||n.setAttribute(`layoutsubtree`,`true`),t.parentNode!==n){n.appendChild(t),d.add(o),n.onpaint=e=>{let t=e.changedElements;for(let e of d)t.includes(e.image)&&(e.needsUpdate=!0)},n.requestPaint();return}if(e.texElementImage2D.length===3)e.texElementImage2D(e.TEXTURE_2D,e.RGBA8,t);else{let n=e.RGBA,r=e.RGBA,i=e.UNSIGNED_BYTE;e.texElementImage2D(e.TEXTURE_2D,0,n,r,i,t)}e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE)}}else if(g.length>0){if(_&&v){let t=Te(g[0]);n.texStorage2D(e.TEXTURE_2D,b,m,t.width,t.height)}for(let t=0,i=g.length;t<i;t++)h=g[t],_?y&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,r,p,h):n.texImage2D(e.TEXTURE_2D,t,m,r,p,h);o.generateMipmaps=!1}else if(_){if(v){let r=Te(t);n.texStorage2D(e.TEXTURE_2D,b,m,r.width,r.height)}y&&n.texSubImage2D(e.TEXTURE_2D,0,0,0,r,p,t)}else n.texImage2D(e.TEXTURE_2D,0,m,r,p,t);O(o)&&o.mipmapsAutoUpdate===!0&&k(c),f.__version=u.version,o.onUpdate&&o.onUpdate(o)}t.__version=o.version}function _e(t,o,s){if(o.image.length!==6)return;let c=me(t,o),l=o.source;n.bindTexture(e.TEXTURE_CUBE_MAP,t.__webglTexture,e.TEXTURE0+s);let u=r.get(l);if(l.version!==u.__version||c===!0){n.activeTexture(e.TEXTURE0+s);let t=jt.getPrimaries(jt.workingColorSpace),r=o.colorSpace===``?null:jt.getPrimaries(o.colorSpace),d=o.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,o.flipY),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,o.premultiplyAlpha),n.pixelStorei(e.UNPACK_ALIGNMENT,o.unpackAlignment),n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,d);let f=o.isCompressedTexture||o.image[0].isCompressedTexture,p=o.image[0]&&o.image[0].isDataTexture,m=[];for(let e=0;e<6;e++)!f&&!p?m[e]=D(o.image[e],!0,i.maxCubemapSize):m[e]=p?o.image[e].image:o.image[e],m[e]=we(o,m[e]);let h=m[0],g=a.convert(o.format,o.colorSpace),_=a.convert(o.type),v=ee(o.internalFormat,g,_,o.normalized,o.colorSpace),y=o.isVideoTexture!==!0,b=u.__version===void 0||c===!0,x=l.dataReady,S=j(o,h);L(e.TEXTURE_CUBE_MAP,o);let C;if(o.isDepthTexture){if(v=te(o.format===ie,o.type),b){if(y)n.texStorage2D(e.TEXTURE_CUBE_MAP,1,v,h.width,h.height);else for(let t=0;t<6;t++)n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,v,h.width,h.height,0,g,_,null)}}else if(f){y&&b&&n.texStorage2D(e.TEXTURE_CUBE_MAP,S,v,h.width,h.height);for(let t=0;t<6;t++){C=m[t].mipmaps;for(let r=0;r<C.length;r++){let i=C[r];o.format===1023?y?x&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,g,_,i.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,v,i.width,i.height,0,g,_,i.data):g===null?U(`WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()`):y?x&&n.compressedTexSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,g,i.data):n.compressedTexImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,v,i.width,i.height,0,i.data)}}}else{if(C=o.mipmaps,y&&b){C.length>0&&S++;let t=Te(m[0]);n.texStorage2D(e.TEXTURE_CUBE_MAP,S,v,t.width,t.height)}for(let t=0;t<6;t++)if(p){y?x&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,m[t].width,m[t].height,g,_,m[t].data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,v,m[t].width,m[t].height,0,g,_,m[t].data);for(let r=0;r<C.length;r++){let i=C[r].image[t].image;y?x&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,i.width,i.height,g,_,i.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,v,i.width,i.height,0,g,_,i.data)}}else{y?x&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,g,_,m[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,v,g,_,m[t]);for(let r=0;r<C.length;r++){let i=C[r];y?x&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,g,_,i.image[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,v,g,_,i.image[t])}}}O(o)&&o.mipmapsAutoUpdate===!0&&k(e.TEXTURE_CUBE_MAP),u.__version=l.version,o.onUpdate&&o.onUpdate(o)}t.__version=o.version}function z(t,i,o,c,l,u){let d=a.convert(o.format,o.colorSpace),f=a.convert(o.type),p=ee(o.internalFormat,d,f,o.normalized,o.colorSpace),m=r.get(i),h=r.get(o);if(h.__renderTarget=i,!m.__hasExternalTextures){let t=Math.max(1,i.width>>u),r=Math.max(1,i.height>>u);l===e.TEXTURE_3D||l===e.TEXTURE_2D_ARRAY?n.texImage3D(l,u,p,t,r,i.depth,0,d,f,null):n.texImage2D(l,u,p,t,r,0,d,f,null)}n.bindFramebuffer(e.FRAMEBUFFER,t),Ce(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,c,l,h.__webglTexture,0,Se(i)):(l===e.TEXTURE_2D||l>=e.TEXTURE_CUBE_MAP_POSITIVE_X&&l<=e.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&e.framebufferTexture2D(e.FRAMEBUFFER,c,l,h.__webglTexture,u),n.bindFramebuffer(e.FRAMEBUFFER,null)}function ve(t,n,r){if(e.bindRenderbuffer(e.RENDERBUFFER,t),n.depthBuffer){let i=n.depthTexture,a=i&&i.isDepthTexture?i.type:null,o=te(n.stencilBuffer,a),c=n.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;Ce(n)?s.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,Se(n),o,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,Se(n),o,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,o,n.width,n.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,c,e.RENDERBUFFER,t)}else{let t=n.textures;for(let i=0;i<t.length;i++){let o=t[i],c=a.convert(o.format,o.colorSpace),l=a.convert(o.type),u=ee(o.internalFormat,c,l,o.normalized,o.colorSpace);Ce(n)?s.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,Se(n),u,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,Se(n),u,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,u,n.width,n.height)}}e.bindRenderbuffer(e.RENDERBUFFER,null)}function ye(t,i,a){let o=i.isWebGLCubeRenderTarget===!0;if(n.bindFramebuffer(e.FRAMEBUFFER,t),!(i.depthTexture&&i.depthTexture.isDepthTexture))throw Error(`THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.`);let c=r.get(i.depthTexture);c.__renderTarget=i;let l=o?i.depthTexture.image[0]:i.depthTexture.image;c.__webglTexture&&l.width===i.width&&l.height===i.height||(l.width=i.width,l.height=i.height,i.depthTexture.needsUpdate=!0),o?ue(i.depthTexture,0):le(i.depthTexture,0);let u=c.__webglTexture,d=Se(i),f=o?e.TEXTURE_CUBE_MAP_POSITIVE_X+a:e.TEXTURE_2D,p=i.depthTexture.format===1027?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;if(i.depthTexture.format===1026)Ce(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,p,f,u,0,d):e.framebufferTexture2D(e.FRAMEBUFFER,p,f,u,0);else if(i.depthTexture.format===1027)Ce(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,p,f,u,0,d):e.framebufferTexture2D(e.FRAMEBUFFER,p,f,u,0);else throw Error(`THREE.WebGLTextures: Unknown depthTexture format.`)}function be(t){let i=r.get(t),a=t.isWebGLCubeRenderTarget===!0;if(i.__boundDepthTexture!==t.depthTexture){let e=t.depthTexture;if(i.__depthDisposeCallback&&i.__depthDisposeCallback(),e){let t=()=>{delete i.__boundDepthTexture,delete i.__depthDisposeCallback,e.removeEventListener(`dispose`,t)};e.addEventListener(`dispose`,t),i.__depthDisposeCallback=t}i.__boundDepthTexture=e}if(t.depthTexture&&!i.__autoAllocateDepthBuffer){if(a)for(let e=0;e<6;e++)ye(i.__webglFramebuffer[e],t,e);else t.texture.mipmaps.length>0?ye(i.__webglFramebuffer[0],t,0):ye(i.__webglFramebuffer,t,0)}else if(a){i.__webglDepthbuffer=[];for(let r=0;r<6;r++)if(n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[r]),i.__webglDepthbuffer[r]===void 0)i.__webglDepthbuffer[r]=e.createRenderbuffer(),ve(i.__webglDepthbuffer[r],t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,a=i.__webglDepthbuffer[r];e.bindRenderbuffer(e.RENDERBUFFER,a),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,a)}}else if(t.texture.mipmaps.length>0?n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[0]):n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer),i.__webglDepthbuffer===void 0)i.__webglDepthbuffer=e.createRenderbuffer(),ve(i.__webglDepthbuffer,t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,r=i.__webglDepthbuffer;e.bindRenderbuffer(e.RENDERBUFFER,r),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,r)}n.bindFramebuffer(e.FRAMEBUFFER,null)}let xe=[];function Se(e){return Math.min(i.maxSamples,e.samples)}function Ce(e){let n=r.get(e);return e.samples>0&&t.has(`WEBGL_multisampled_render_to_texture`)===!0&&n.__useRenderToTexture!==!1}function B(e){let t=o.render.frame;u.get(e)!==t&&(u.set(e,t),e.update())}function we(e,t){let n=e.colorSpace,r=e.format,i=e.type;return e.isCompressedTexture===!0||e.isVideoTexture===!0||n!==`srgb-linear`&&n!==``&&(jt.getTransfer(n)===`srgb`?(r!==1023||i!==1009)&&U(`WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType.`):st(`WebGLTextures: Unsupported texture color space:`,n)),t}function Te(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement?(l.width=e.naturalWidth||e.width,l.height=e.naturalHeight||e.height):typeof VideoFrame<`u`&&e instanceof VideoFrame?(l.width=e.displayWidth,l.height=e.displayHeight):(l.width=e.width,l.height=e.height),l}this.allocateTextureUnit=function(){let e=I;return e>=i.maxTextures&&U(`WebGLTextures: Trying to use `+(e+1)+` texture units while this GPU supports only `+i.maxTextures),I+=1,e},this.resetTextureUnits=function(){I=0},this.getTextureUnits=function(){return I},this.setTextureUnits=function(e){I=e},this.setTexture2D=le,this.setTexture2DArray=function(t,i){let a=r.get(t);t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version?R(a,t,i):(t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null),n.bindTexture(e.TEXTURE_2D_ARRAY,a.__webglTexture,e.TEXTURE0+i))},this.setTexture3D=function(t,i){let a=r.get(t);t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version?R(a,t,i):n.bindTexture(e.TEXTURE_3D,a.__webglTexture,e.TEXTURE0+i)},this.setTextureCube=ue,this.rebindTextures=function(t,n,i){let a=r.get(t);n!==void 0&&z(a.__webglFramebuffer,t,t.texture,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,0),i!==void 0&&be(t)},this.setupRenderTarget=function(t){let i=t.texture,s=r.get(t),c=r.get(i);t.addEventListener(`dispose`,re),ne(t);let l=t.textures,u=t.isWebGLCubeRenderTarget===!0,d=l.length>1;if(d||(c.__webglTexture===void 0&&(c.__webglTexture=e.createTexture()),c.__version=i.version,o.memory.textures++),u){s.__webglFramebuffer=[];for(let t=0;t<6;t++)if(i.mipmaps.length>0){s.__webglFramebuffer[t]=[];for(let n=0;n<i.mipmaps.length;n++)s.__webglFramebuffer[t][n]=e.createFramebuffer()}else s.__webglFramebuffer[t]=e.createFramebuffer()}else{if(i.mipmaps.length>0){s.__webglFramebuffer=[];for(let t=0;t<i.mipmaps.length;t++)s.__webglFramebuffer[t]=e.createFramebuffer()}else s.__webglFramebuffer=e.createFramebuffer();if(d)for(let t=0,n=l.length;t<n;t++){let n=r.get(l[t]);n.__webglTexture===void 0&&(n.__webglTexture=e.createTexture(),o.memory.textures++)}if(t.samples>0&&Ce(t)===!1){s.__webglMultisampledFramebuffer=e.createFramebuffer(),s.__webglColorRenderbuffer=[],n.bindFramebuffer(e.FRAMEBUFFER,s.__webglMultisampledFramebuffer);for(let n=0;n<l.length;n++){let r=l[n];s.__webglColorRenderbuffer[n]=e.createRenderbuffer(),e.bindRenderbuffer(e.RENDERBUFFER,s.__webglColorRenderbuffer[n]);let i=a.convert(r.format,r.colorSpace),o=a.convert(r.type),c=ee(r.internalFormat,i,o,r.normalized,r.colorSpace,t.isXRRenderTarget===!0),u=Se(t);e.renderbufferStorageMultisample(e.RENDERBUFFER,u,c,t.width,t.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+n,e.RENDERBUFFER,s.__webglColorRenderbuffer[n])}e.bindRenderbuffer(e.RENDERBUFFER,null),t.depthBuffer&&(s.__webglDepthRenderbuffer=e.createRenderbuffer(),ve(s.__webglDepthRenderbuffer,t,!0)),n.bindFramebuffer(e.FRAMEBUFFER,null)}}if(u){n.bindTexture(e.TEXTURE_CUBE_MAP,c.__webglTexture),L(e.TEXTURE_CUBE_MAP,i);for(let n=0;n<6;n++)if(i.mipmaps.length>0)for(let r=0;r<i.mipmaps.length;r++)z(s.__webglFramebuffer[n][r],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,r);else z(s.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,0);O(i)?k(e.TEXTURE_CUBE_MAP):i.mipmaps.length>0&&e.texParameteri(e.TEXTURE_CUBE_MAP,e.TEXTURE_MAX_LEVEL,i.mipmaps.length-1),n.unbindTexture()}else if(d){for(let i=0,a=l.length;i<a;i++){let a=l[i],o=r.get(a),c=e.TEXTURE_2D;(t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(c=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(c,o.__webglTexture),L(c,a),z(s.__webglFramebuffer,t,a,e.COLOR_ATTACHMENT0+i,c,0),O(a)&&k(c)}n.unbindTexture()}else{let r=e.TEXTURE_2D;if((t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(r=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(r,c.__webglTexture),L(r,i),i.mipmaps.length>0)for(let n=0;n<i.mipmaps.length;n++)z(s.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,r,n);else z(s.__webglFramebuffer,t,i,e.COLOR_ATTACHMENT0,r,0);O(i)?k(r):i.mipmaps.length>0&&e.texParameteri(r,e.TEXTURE_MAX_LEVEL,i.mipmaps.length-1),n.unbindTexture()}t.depthBuffer&&be(t)},this.updateRenderTargetMipmap=function(e){let t=e.textures;for(let i=0,a=t.length;i<a;i++){let a=t[i];if(O(a)&&a.mipmapsAutoUpdate===!0){let t=A(e),i=r.get(a).__webglTexture;n.bindTexture(t,i),k(t),n.unbindTexture()}}},this.updateMultisampleRenderTarget=function(t){if(t.samples>0){if(Ce(t)===!1){let i=t.textures,a=t.width,o=t.height,s=e.COLOR_BUFFER_BIT,l=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,u=r.get(t),d=i.length>1;if(d)for(let t=0;t<i.length;t++)n.bindFramebuffer(e.FRAMEBUFFER,u.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,null),n.bindFramebuffer(e.FRAMEBUFFER,u.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,null,0);n.bindFramebuffer(e.READ_FRAMEBUFFER,u.__webglMultisampledFramebuffer),t.texture.mipmaps.length>0?n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglFramebuffer[0]):n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglFramebuffer);for(let n=0;n<i.length;n++){if(t.resolveDepthBuffer&&(t.depthBuffer&&(s|=e.DEPTH_BUFFER_BIT),t.stencilBuffer&&t.resolveStencilBuffer&&(s|=e.STENCIL_BUFFER_BIT)),d){e.framebufferRenderbuffer(e.READ_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.RENDERBUFFER,u.__webglColorRenderbuffer[n]);let t=r.get(i[n]).__webglTexture;e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,t,0)}e.blitFramebuffer(0,0,a,o,0,0,a,o,s,e.NEAREST),c===!0&&(xe.length=0,xe.push(e.COLOR_ATTACHMENT0+n),t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&xe.push(l),e.invalidateFramebuffer(e.READ_FRAMEBUFFER,xe))}if(n.bindFramebuffer(e.READ_FRAMEBUFFER,null),n.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),d)for(let t=0;t<i.length;t++){n.bindFramebuffer(e.FRAMEBUFFER,u.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,u.__webglColorRenderbuffer[t]);let a=r.get(i[t]).__webglTexture;n.bindFramebuffer(e.FRAMEBUFFER,u.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,a,0)}n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglMultisampledFramebuffer)}else if(t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&c){let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,[n])}}},this.setupDepthRenderbuffer=be,this.setupFrameBufferTexture=z,this.useMultisampledRTT=Ce,this.dispose=function(){for(let e of C){let t=e.deref();t!==void 0&&(t.isRenderTarget===!0?ae(t):P(t))}C.clear(),d.clear()}}function Cu(e,t){function n(n,r=``){let i,a=jt.getTransfer(r);if(n===1009)return e.UNSIGNED_BYTE;if(n===1017)return e.UNSIGNED_SHORT_4_4_4_4;if(n===1018)return e.UNSIGNED_SHORT_5_5_5_1;if(n===35902)return e.UNSIGNED_INT_5_9_9_9_REV;if(n===35899)return e.UNSIGNED_INT_10F_11F_11F_REV;if(n===1010)return e.BYTE;if(n===1011)return e.SHORT;if(n===1012)return e.UNSIGNED_SHORT;if(n===1013)return e.INT;if(n===1014)return e.UNSIGNED_INT;if(n===1015)return e.FLOAT;if(n===1016)return e.HALF_FLOAT;if(n===1021)return e.ALPHA;if(n===1022)return e.RGB;if(n===1023)return e.RGBA;if(n===1026)return e.DEPTH_COMPONENT;if(n===1027)return e.DEPTH_STENCIL;if(n===1028)return e.RED;if(n===1029)return e.RED_INTEGER;if(n===1030)return e.RG;if(n===1031)return e.RG_INTEGER;if(n===1033)return e.RGBA_INTEGER;if(n===33776||n===33777||n===33778||n===33779){if(a===`srgb`){if(i=t.get(`WEBGL_compressed_texture_s3tc_srgb`),i!==null){if(n===33776)return i.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null}else if(i=t.get(`WEBGL_compressed_texture_s3tc`),i!==null){if(n===33776)return i.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null}if(n===35840||n===35841||n===35842||n===35843){if(i=t.get(`WEBGL_compressed_texture_pvrtc`),i!==null){if(n===35840)return i.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===35841)return i.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===35842)return i.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===35843)return i.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null}if(n===36196||n===37492||n===37496||n===37488||n===37489||n===37490||n===37491){if(i=t.get(`WEBGL_compressed_texture_etc`),i!==null){if(n===36196||n===37492)return a===`srgb`?i.COMPRESSED_SRGB8_ETC2:i.COMPRESSED_RGB8_ETC2;if(n===37496)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:i.COMPRESSED_RGBA8_ETC2_EAC;if(n===37488)return i.COMPRESSED_R11_EAC;if(n===37489)return i.COMPRESSED_SIGNED_R11_EAC;if(n===37490)return i.COMPRESSED_RG11_EAC;if(n===37491)return i.COMPRESSED_SIGNED_RG11_EAC}else return null}if(n===37808||n===37809||n===37810||n===37811||n===37812||n===37813||n===37814||n===37815||n===37816||n===37817||n===37818||n===37819||n===37820||n===37821){if(i=t.get(`WEBGL_compressed_texture_astc`),i!==null){if(n===37808)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:i.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===37809)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:i.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===37810)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:i.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===37811)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:i.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===37812)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:i.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===37813)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:i.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===37814)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:i.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===37815)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:i.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===37816)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:i.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===37817)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:i.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===37818)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:i.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===37819)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:i.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===37820)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:i.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===37821)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:i.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null}if(n===36492||n===36494||n===36495){if(i=t.get(`EXT_texture_compression_bptc`),i!==null){if(n===36492)return a===`srgb`?i.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:i.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===36494)return i.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===36495)return i.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null}if(n===36283||n===36284||n===36285||n===36286){if(i=t.get(`EXT_texture_compression_rgtc`),i!==null){if(n===36283)return i.COMPRESSED_RED_RGTC1_EXT;if(n===36284)return i.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===36285)return i.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===36286)return i.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null}return n===1020?e.UNSIGNED_INT_24_8:e[n]===void 0?null:e[n]}return{convert:n}}var wu=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,Tu=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`,Eu=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let n=new Mi(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,n=new ho({vertexShader:wu,fragmentShader:Tu,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new Yr(new no(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},Du=class extends dt{constructor(e,t){super();let n=this,r=null,i=1,a=null,o=`local-floor`,s=1,c=null,l=null,u=null,d=null,f=null,p=null,m=typeof XRWebGLBinding<`u`,h=new Eu,g={},_=t.getContextAttributes(),v=null,y=null,b=[],S=[],C=new W,w=null,T=null,D=new es;D.viewport=new Ht;let O=new es;O.viewport=new Ht;let k=[D,O],A=new us,te=null,j=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(e){let t=b[e];return t===void 0&&(t=new wn,b[e]=t),t.getTargetRaySpace()},this.getControllerGrip=function(e){let t=b[e];return t===void 0&&(t=new wn,b[e]=t),t.getGripSpace()},this.getHand=function(e){let t=b[e];return t===void 0&&(t=new wn,b[e]=t),t.getHandSpace()};function ne(e){let t=S.indexOf(e.inputSource);if(t===-1)return;let n=b[t];n!==void 0&&(n.update(e.inputSource,e.frame,c||a),n.dispatchEvent({type:e.type,data:e.inputSource}))}function M(){r.removeEventListener(`select`,ne),r.removeEventListener(`selectstart`,ne),r.removeEventListener(`selectend`,ne),r.removeEventListener(`squeeze`,ne),r.removeEventListener(`squeezestart`,ne),r.removeEventListener(`squeezeend`,ne),r.removeEventListener(`end`,M),r.removeEventListener(`inputsourceschange`,P);for(let e=0;e<b.length;e++){let t=S[e];t!==null&&(S[e]=null,b[e].disconnect(t))}te=null,j=null,h.reset();for(let e in g)delete g[e];if(e.setRenderTarget(v),f=null,d=null,u=null,r=null,y=null,I.stop(),n.isPresenting=!1,e.setPixelRatio(w),e.setSize(C.width,C.height,!1),T!==null){let e=T.camera;e.fov=T.fov,e.zoom=T.zoom,e.updateProjectionMatrix(),T=null}n.dispatchEvent({type:`sessionend`})}this.setFramebufferScaleFactor=function(e){i=e,n.isPresenting===!0&&U(`WebXRManager: Cannot change framebuffer scale while presenting.`)},this.setReferenceSpaceType=function(e){o=e,n.isPresenting===!0&&U(`WebXRManager: Cannot change reference space type while presenting.`)},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function(e){c=e},this.getBaseLayer=function(){return d===null?f:d},this.getBinding=function(){return u===null&&m&&(u=new XRWebGLBinding(r,t)),u},this.getFrame=function(){return p},this.getSession=function(){return r},this.setSession=async function(l){if(r=l,r!==null){if(v=e.getRenderTarget(),r.addEventListener(`select`,ne),r.addEventListener(`selectstart`,ne),r.addEventListener(`selectend`,ne),r.addEventListener(`squeeze`,ne),r.addEventListener(`squeezestart`,ne),r.addEventListener(`squeezeend`,ne),r.addEventListener(`end`,M),r.addEventListener(`inputsourceschange`,P),_.xrCompatible!==!0&&await t.makeXRCompatible(),w=e.getPixelRatio(),e.getSize(C),m&&`createProjectionLayer`in XRWebGLBinding.prototype){let n=null,a=null,o=null;_.depth&&(o=_.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,n=_.stencil?ie:re,a=_.stencil?ee:E);let s={colorFormat:t.RGBA8,depthFormat:o,scaleFactor:i};u=this.getBinding(),d=u.createProjectionLayer(s),r.updateRenderState({layers:[d]}),e.setPixelRatio(1),e.setSize(d.textureWidth,d.textureHeight,!1),y=new Wt(d.textureWidth,d.textureHeight,{format:N,type:x,depthTexture:new Ai(d.textureWidth,d.textureHeight,a,void 0,void 0,void 0,void 0,void 0,void 0,n),stencilBuffer:_.stencil,colorSpace:e.outputColorSpace,samples:_.antialias?4:0,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1,storeMultisampledDepthBuffer:d.ignoreDepthValues===!1,storeMultisampledStencilBuffer:d.ignoreDepthValues===!1})}else{let n={antialias:_.antialias,alpha:!0,depth:_.depth,stencil:_.stencil,framebufferScaleFactor:i};f=new XRWebGLLayer(r,t,n),r.updateRenderState({baseLayer:f}),e.setPixelRatio(1),e.setSize(f.framebufferWidth,f.framebufferHeight,!1),y=new Wt(f.framebufferWidth,f.framebufferHeight,{format:N,type:x,colorSpace:e.outputColorSpace,stencilBuffer:_.stencil,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1,storeMultisampledDepthBuffer:f.ignoreDepthValues===!1,storeMultisampledStencilBuffer:f.ignoreDepthValues===!1})}y.isXRRenderTarget=!0,this.setFoveation(s),c=null,a=await r.requestReferenceSpace(o),I.setContext(r),I.start(),n.isPresenting=!0,n.dispatchEvent({type:`sessionstart`})}},this.getEnvironmentBlendMode=function(){if(r!==null)return r.environmentBlendMode},this.getDepthTexture=function(){return h.getDepthTexture()};function P(e){for(let t=0;t<e.removed.length;t++){let n=e.removed[t],r=S.indexOf(n);r>=0&&(S[r]=null,b[r].disconnect(n))}for(let t=0;t<e.added.length;t++){let n=e.added[t],r=S.indexOf(n);if(r===-1){for(let e=0;e<b.length;e++)if(e>=S.length){S.push(n),r=e;break}else if(S[e]===null){S[e]=n,r=e;break}if(r===-1)break}let i=b[r];i&&i.connect(n)}}function ae(e,t){t===null?e.matrixWorld.copy(e.matrix):e.matrixWorld.multiplyMatrices(t.matrixWorld,e.matrix),e.matrixWorldInverse.copy(e.matrixWorld).invert()}this.updateCamera=function(e){if(r===null)return;let t=e.near,n=e.far;h.texture!==null&&(h.depthNear>0&&(t=h.depthNear),h.depthFar>0&&(n=h.depthFar)),A.near=O.near=D.near=t,A.far=O.far=D.far=n,(te!==A.near||j!==A.far)&&(r.updateRenderState({depthNear:A.near,depthFar:A.far}),te=A.near,j=A.far),A.layers.mask=e.layers.mask|6,D.layers.mask=A.layers.mask&-5,O.layers.mask=A.layers.mask&-3;let i=e.parent,a=A.cameras;ae(A,i);for(let e=0;e<a.length;e++)ae(a[e],i);A.projectionMatrix.copy(D.projectionMatrix),A.projectionMatrixInverse.copy(D.projectionMatrixInverse),T===null&&e.isPerspectiveCamera&&(T={camera:e,fov:e.fov,zoom:e.zoom}),F(e,A,i)};function F(e,t,n){n===null?e.matrix.copy(t.matrixWorld):(e.matrix.copy(n.matrixWorld),e.matrix.invert(),e.matrix.multiply(t.matrixWorld)),e.matrix.decompose(e.position,e.quaternion,e.scale),e.updateMatrixWorld(!0),e.projectionMatrix.copy(t.projectionMatrix),e.projectionMatrixInverse.copy(t.projectionMatrixInverse),e.isPerspectiveCamera&&(e.fov=mt*2*Math.atan(1/e.projectionMatrix.elements[5]),e.zoom=1)}this.getCamera=function(){return A},this.getFoveation=function(){if(d!==null||f!==null)return s},this.setFoveation=function(e){s=e,d!==null&&(d.fixedFoveation=e),f!==null&&f.fixedFoveation!==void 0&&(f.fixedFoveation=e)},this.hasDepthSensing=function(){return h.texture!==null},this.getDepthSensingMesh=function(){return h.getMesh(A)},this.getCameraTexture=function(e){return g[e]};let oe=null;function se(t,i){if(l=i.getViewerPose(c||a),p=i,l!==null){let t=l.views;f!==null&&(e.setRenderTargetFramebuffer(y,f.framebuffer),e.setRenderTarget(y));let i=!1;t.length!==A.cameras.length&&(A.cameras.length=0,i=!0);for(let n=0;n<t.length;n++){let r=t[n],a=null;if(f!==null)a=f.getViewport(r);else{let t=u.getViewSubImage(d,r);a=t.viewport,n===0&&(e.setRenderTargetTextures(y,t.colorTexture,t.depthStencilTexture),e.setRenderTarget(y))}let o=k[n];o===void 0&&(o=new es,o.layers.enable(n),o.viewport=new Ht,k[n]=o),o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.projectionMatrix.fromArray(r.projectionMatrix),o.projectionMatrixInverse.copy(o.projectionMatrix).invert(),o.viewport.set(a.x,a.y,a.width,a.height),n===0&&(A.matrix.copy(o.matrix),A.matrix.decompose(A.position,A.quaternion,A.scale)),i===!0&&A.cameras.push(o)}let a=r.enabledFeatures;if(a&&a.includes(`depth-sensing`)&&r.depthUsage==`gpu-optimized`&&m){u=n.getBinding();let e=u.getDepthInformation(t[0]);e&&e.isValid&&e.texture&&h.init(e,r.renderState)}if(a&&a.includes(`camera-access`)&&m){e.state.unbindTexture(),u=n.getBinding();for(let e=0;e<t.length;e++){let n=t[e].camera;if(n){let e=g[n];e||(e=new Mi,g[n]=e);let t=u.getCameraImage(n);e.sourceTexture=t}}}}for(let e=0;e<b.length;e++){let t=S[e],n=b[e];t!==null&&n!==void 0&&n.update(t,i,c||a)}oe&&oe(t,i),i.detectedPlanes&&n.dispatchEvent({type:`planesdetected`,data:i}),p=null}let I=new Ts;I.setAnimationLoop(se),this.setAnimationLoop=function(e){oe=e},this.dispose=function(){}}},Ou=new qt,ku=new Et;ku.set(-1,0,0,0,1,0,0,0,1);function Au(e,t){function n(e,t){e.matrixAutoUpdate===!0&&e.updateMatrix(),t.value.copy(e.matrix)}function r(t,n){n.color.getRGB(t.fogColor.value,uo(e)),n.isFog?(t.fogNear.value=n.near,t.fogFar.value=n.far):n.isFogExp2&&(t.fogDensity.value=n.density)}function i(e,t,n,r,i){t.isNodeMaterial?t.uniformsNeedUpdate=!1:t.isMeshBasicMaterial?a(e,t):t.isMeshLambertMaterial?(a(e,t),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)):t.isMeshToonMaterial?(a(e,t),d(e,t)):t.isMeshPhongMaterial?(a(e,t),u(e,t),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)):t.isMeshStandardMaterial?(a(e,t),f(e,t),t.isMeshPhysicalMaterial&&p(e,t,i)):t.isMeshMatcapMaterial?(a(e,t),m(e,t)):t.isMeshDepthMaterial?a(e,t):t.isMeshDistanceMaterial?(a(e,t),h(e,t)):t.isMeshNormalMaterial?a(e,t):t.isLineBasicMaterial?(o(e,t),t.isLineDashedMaterial&&s(e,t)):t.isPointsMaterial?c(e,t,n,r):t.isSpriteMaterial?l(e,t):t.isShadowMaterial?(e.color.value.copy(t.color),e.opacity.value=t.opacity):t.isShaderMaterial&&(t.uniformsNeedUpdate=!1)}function a(e,r){e.opacity.value=r.opacity,r.color&&e.diffuse.value.copy(r.color),r.emissive&&e.emissive.value.copy(r.emissive).multiplyScalar(r.emissiveIntensity),r.map&&(e.map.value=r.map,n(r.map,e.mapTransform)),r.alphaMap&&(e.alphaMap.value=r.alphaMap,n(r.alphaMap,e.alphaMapTransform)),r.bumpMap&&(e.bumpMap.value=r.bumpMap,n(r.bumpMap,e.bumpMapTransform),e.bumpScale.value=r.bumpScale,r.side===1&&(e.bumpScale.value*=-1)),r.normalMap&&(e.normalMap.value=r.normalMap,n(r.normalMap,e.normalMapTransform),e.normalScale.value.copy(r.normalScale),r.side===1&&e.normalScale.value.negate()),r.displacementMap&&(e.displacementMap.value=r.displacementMap,n(r.displacementMap,e.displacementMapTransform),e.displacementScale.value=r.displacementScale,e.displacementBias.value=r.displacementBias),r.emissiveMap&&(e.emissiveMap.value=r.emissiveMap,n(r.emissiveMap,e.emissiveMapTransform)),r.specularMap&&(e.specularMap.value=r.specularMap,n(r.specularMap,e.specularMapTransform)),r.alphaTest>0&&(e.alphaTest.value=r.alphaTest);let i=t.get(r),a=i.envMap,o=i.envMapRotation;a&&(e.envMap.value=a,e.envMapRotation.value.setFromMatrix4(Ou.makeRotationFromEuler(o)).transpose(),a.isCubeTexture&&a.isRenderTargetTexture===!1&&e.envMapRotation.value.premultiply(ku),e.reflectivity.value=r.reflectivity,e.ior.value=r.ior,e.refractionRatio.value=r.refractionRatio),r.lightMap&&(e.lightMap.value=r.lightMap,e.lightMapIntensity.value=r.lightMapIntensity,n(r.lightMap,e.lightMapTransform)),r.aoMap&&(e.aoMap.value=r.aoMap,e.aoMapIntensity.value=r.aoMapIntensity,n(r.aoMap,e.aoMapTransform))}function o(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform))}function s(e,t){e.dashSize.value=t.dashSize,e.totalSize.value=t.dashSize+t.gapSize,e.scale.value=t.scale}function c(e,t,r,i){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.size.value=t.size*r,e.scale.value=i*.5,t.map&&(e.map.value=t.map,n(t.map,e.uvTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function l(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.rotation.value=t.rotation,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function u(e,t){e.specular.value.copy(t.specular),e.shininess.value=Math.max(t.shininess,1e-4)}function d(e,t){t.gradientMap&&(e.gradientMap.value=t.gradientMap)}function f(e,t){e.metalness.value=t.metalness,t.metalnessMap&&(e.metalnessMap.value=t.metalnessMap,n(t.metalnessMap,e.metalnessMapTransform)),e.roughness.value=t.roughness,t.roughnessMap&&(e.roughnessMap.value=t.roughnessMap,n(t.roughnessMap,e.roughnessMapTransform)),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)}function p(e,t,r){e.ior.value=t.ior,t.diffuseRoughness>0&&(e.diffuseRoughness.value=t.diffuseRoughness,t.diffuseRoughnessMap&&(e.diffuseRoughnessMap.value=t.diffuseRoughnessMap,n(t.diffuseRoughnessMap,e.diffuseRoughnessMapTransform))),t.sheen>0&&(e.sheenColor.value.copy(t.sheenColor).multiplyScalar(t.sheen),e.sheenRoughness.value=t.sheenRoughness,t.sheenColorMap&&(e.sheenColorMap.value=t.sheenColorMap,n(t.sheenColorMap,e.sheenColorMapTransform)),t.sheenRoughnessMap&&(e.sheenRoughnessMap.value=t.sheenRoughnessMap,n(t.sheenRoughnessMap,e.sheenRoughnessMapTransform))),t.clearcoat>0&&(e.clearcoat.value=t.clearcoat,e.clearcoatRoughness.value=t.clearcoatRoughness,t.clearcoatMap&&(e.clearcoatMap.value=t.clearcoatMap,n(t.clearcoatMap,e.clearcoatMapTransform)),t.clearcoatRoughnessMap&&(e.clearcoatRoughnessMap.value=t.clearcoatRoughnessMap,n(t.clearcoatRoughnessMap,e.clearcoatRoughnessMapTransform)),t.clearcoatNormalMap&&(e.clearcoatNormalMap.value=t.clearcoatNormalMap,n(t.clearcoatNormalMap,e.clearcoatNormalMapTransform),e.clearcoatNormalScale.value.copy(t.clearcoatNormalScale),t.side===1&&e.clearcoatNormalScale.value.negate())),t.dispersion>0&&(e.dispersion.value=t.dispersion),t.retroreflectivity>0&&(e.retroreflectivity.value=t.retroreflectivity),t.iridescence>0&&(e.iridescence.value=t.iridescence,e.iridescenceIOR.value=t.iridescenceIOR,e.iridescenceThicknessMinimum.value=t.iridescenceThicknessMinimum,e.iridescenceThicknessMaximum.value=t.iridescenceThicknessMaximum,t.iridescenceMap&&(e.iridescenceMap.value=t.iridescenceMap,n(t.iridescenceMap,e.iridescenceMapTransform)),t.iridescenceThicknessMap&&(e.iridescenceThicknessMap.value=t.iridescenceThicknessMap,n(t.iridescenceThicknessMap,e.iridescenceThicknessMapTransform))),t.transmission>0&&(e.transmission.value=t.transmission,e.transmissionSamplerMap.value=r.texture,e.transmissionSamplerSize.value.set(r.width,r.height),t.transmissionMap&&(e.transmissionMap.value=t.transmissionMap,n(t.transmissionMap,e.transmissionMapTransform)),e.thickness.value=t.thickness,t.thicknessMap&&(e.thicknessMap.value=t.thicknessMap,n(t.thicknessMap,e.thicknessMapTransform)),e.attenuationDistance.value=t.attenuationDistance,e.attenuationColor.value.copy(t.attenuationColor)),t.anisotropy>0&&(e.anisotropyVector.value.set(t.anisotropy*Math.cos(t.anisotropyRotation),t.anisotropy*Math.sin(t.anisotropyRotation)),t.anisotropyMap&&(e.anisotropyMap.value=t.anisotropyMap,n(t.anisotropyMap,e.anisotropyMapTransform))),e.specularIntensity.value=t.specularIntensity,e.specularColor.value.copy(t.specularColor),t.specularColorMap&&(e.specularColorMap.value=t.specularColorMap,n(t.specularColorMap,e.specularColorMapTransform)),t.specularIntensityMap&&(e.specularIntensityMap.value=t.specularIntensityMap,n(t.specularIntensityMap,e.specularIntensityMapTransform))}function m(e,t){t.matcap&&(e.matcap.value=t.matcap)}function h(e,n){let r=t.get(n).light;e.referencePosition.value.setFromMatrixPosition(r.matrixWorld),e.nearDistance.value=r.shadow.camera.near,e.farDistance.value=r.shadow.camera.far}return{refreshFogUniforms:r,refreshMaterialUniforms:i}}function ju(e,t,n,r){let i={},a={};function o(e,t){let n=t.program;r.uniformBlockBinding(e,n,i[e.id])}function s(e,n){let o=i[e.id];o===void 0&&(m(e),o=c(e),i[e.id]=o,e.addEventListener(`dispose`,g));let s=n.program;r.updateUBOMapping(e,s);let u=t.render.frame;a[e.id]!==u&&(l(e),a[e.id]=u)}function c(t){let n=e.createBuffer(),r=t.__size,i=t.usage;return e.bindBuffer(e.UNIFORM_BUFFER,n),e.bufferData(e.UNIFORM_BUFFER,r,i),e.bindBuffer(e.UNIFORM_BUFFER,null),n}function l(t){let n=i[t.id],r=t.uniforms,a=t.__cache;e.bindBuffer(e.UNIFORM_BUFFER,n);for(let e=0,t=r.length;e<t;e++){let t=r[e];if(Array.isArray(t))for(let n=0,r=t.length;n<r;n++)u(t[n],e,n,a);else u(t,e,0,a)}e.bindBuffer(e.UNIFORM_BUFFER,null)}function u(t,n,r,i){if(f(t,n,r,i)===!0){let n=t.__offset,r=t.value;if(Array.isArray(r)){let e=0;for(let n=0;n<r.length;n++){let i=r[n],a=h(i,!0);d(i,t.__data,e),e+=a.storage/Float32Array.BYTES_PER_ELEMENT}}else d(r,t.__data,0);e.bufferSubData(e.UNIFORM_BUFFER,n,t.__data)}}function d(e,t,n){typeof e==`number`||typeof e==`boolean`?t[n]=e:e.isMatrix3?(t[n]=e.elements[0],t[n+1]=e.elements[1],t[n+2]=e.elements[2],t[n+3]=0,t[n+4]=e.elements[3],t[n+5]=e.elements[4],t[n+6]=e.elements[5],t[n+7]=0,t[n+8]=e.elements[6],t[n+9]=e.elements[7],t[n+10]=e.elements[8],t[n+11]=0):ArrayBuffer.isView(e)?t.set(e.subarray(0,t.length-n),n):e.toArray(t,n)}function f(e,t,n,r){let i=e.value,a=t+`_`+n;if(Array.isArray(i)){r[a]===void 0&&(r[a]=[]);let e=r[a],t=!1;for(let n=0;n<i.length;n++)p(i[n],e,n)===!0&&(t=!0);return t}return p(i,r,a)}function p(e,t,n){if(t[n]===void 0)return t[n]=typeof e==`number`||typeof e==`boolean`?e:ArrayBuffer.isView(e)?e.slice():e.clone(),!0;{let r=t[n];if(typeof e==`number`||typeof e==`boolean`){if(r!==e)return t[n]=e,!0}else if(ArrayBuffer.isView(e))return!0;else if(r.equals(e)===!1)return r.copy(e),!0}return!1}function m(e){let t=e.uniforms,n=0;for(let e=0,r=t.length;e<r;e++){let r=Array.isArray(t[e])?t[e]:[t[e]];for(let i=0,a=r.length;i<a;i++){let a=r[i],o=Array.isArray(a.value)?a.value:[a.value],s=Array.isArray(t[e])||Array.isArray(a.value),c=n;for(let e=0,t=o.length;e<t;e++){let t=h(o[e],s),r=n%16,i=r%t.boundary,a=r+i;n+=i,a!==0&&16-a<t.storage&&(n+=16-a),e===0&&(c=n),n+=t.storage}a.__data=new(a.type===`int`?Int32Array:a.type===`uint`?Uint32Array:Float32Array)((n-c)/Float32Array.BYTES_PER_ELEMENT),a.__offset=c}}let r=n%16;return r>0&&(n+=16-r),e.__size=n,e.__cache={},this}function h(e,t){let n={boundary:0,storage:0};return typeof e==`number`||typeof e==`boolean`?(n.boundary=4,n.storage=4):e.isVector2?(n.boundary=8,n.storage=8):e.isVector3||e.isColor?(n.boundary=16,n.storage=12):e.isVector4?(n.boundary=16,n.storage=16):e.isMatrix3?(n.boundary=16,n.storage=48):e.isMatrix4?(n.boundary=16,n.storage=64):e.isTexture?U(`WebGLRenderer: Texture samplers can not be part of an uniforms group.`):ArrayBuffer.isView(e)?(n.boundary=16,n.storage=e.byteLength):U(`WebGLRenderer: Unsupported uniform value type.`,e),t===!0&&(n.boundary=16,n.storage=Math.ceil(n.storage/16)*16),n}function g(t){let n=t.target;n.removeEventListener(`dispose`,g),e.deleteBuffer(i[n.id]),delete i[n.id],delete a[n.id]}function _(){for(let t in i)e.deleteBuffer(i[t]);i={},a={}}return{bind:o,update:s,dispose:_}}var Mu=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),Nu=null;function Pu(){return Nu===null&&(Nu=new li(Mu,16,16,F,O),Nu.name=`DFG_LUT`,Nu.minFilter=v,Nu.magFilter=v,Nu.wrapS=p,Nu.wrapT=p,Nu.generateMipmaps=!1,Nu.needsUpdate=!0),Nu}var Fu=class{constructor(e={}){let{canvas:t=rt(),context:n=null,depth:r=!0,stencil:i=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:s=!0,preserveDrawingBuffer:c=!1,powerPreference:l=`default`,failIfMajorPerformanceCaveat:u=!1,reversedDepthBuffer:d=!1,outputBufferType:f=x}=e;this.isWebGLRenderer=!0;let p;if(n!==null){if(typeof WebGLRenderingContext<`u`&&n instanceof WebGLRenderingContext)throw Error(`THREE.WebGLRenderer: WebGL 1 is not supported since r163.`);p=n.getContextAttributes().alpha}else p=a;let m=f,h=new Set([se,oe,ae]),g=new Set([x,E,w,ee,k,A]),_=new Uint32Array(4),v=new Int32Array(4),y={textures:[],min:[],max:[],resolution:[]},S=null,C=null,T=[],D=[],te=null;this.domElement=t,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=0,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let j=this,ne=!1,M=null,N=null,re=null,ie=null;this._outputColorSpace=Ge;let P=0,F=0,I=null,ce=-1,le=null,ue=new Ht,de=new Ht,fe=null,pe=new K(0),L=0,me=t.width,he=t.height,ge=1,R=null,_e=null,z=new Ht(0,0,me,he),ve=new Ht(0,0,me,he),ye=!1,be=new Ti,xe=new Di,Se=!1,Ce=!1,B=new qt,we=new G,Te=new Ht,Ee={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},De=!1;function Oe(){return I===null?ge:1}let V=n;function ke(e,n){return t.getContext(e,n)}let Ae,je,H,Me,Ne,Pe,Fe,Ie,Le,Re,ze,Be,Ve,He,Ue,We,Ke,qe,Je,Ye,Xe,Ze,Qe;try{let e={alpha:!0,depth:r,stencil:i,antialias:o,premultipliedAlpha:s,preserveDrawingBuffer:c,powerPreference:l,failIfMajorPerformanceCaveat:u};if(`setAttribute`in t&&t.setAttribute(`data-engine`,`three.js r187`),t.addEventListener(`webglcontextlost`,nt,!1),t.addEventListener(`webglcontextrestored`,it,!1),t.addEventListener(`webglcontextcreationerror`,ot,!1),V===null){let t=`webgl2`;if(V=ke(t,e),V===null)throw ke(t)?Error(`THREE.WebGLRenderer: Error creating WebGL context with your selected attributes.`):Error(`THREE.WebGLRenderer: Error creating WebGL context.`)}et()}catch(e){throw t.removeEventListener(`webglcontextlost`,nt,!1),t.removeEventListener(`webglcontextrestored`,it,!1),t.removeEventListener(`webglcontextcreationerror`,ot,!1),st(`WebGLRenderer: `+e.message),e}function et(){Ae=new tc(V),Ae.init(),Xe=new Cu(V,Ae),je=new Fs(V,Ae,e,Xe),H=new xu(V,Ae),je.reversedDepthBuffer&&d&&H.buffers.depth.setReversed(!0),N=V.createFramebuffer(),re=V.createFramebuffer(),ie=V.createFramebuffer(),Me=new ic(V),Ne=new tu,Pe=new Su(V,Ae,H,Ne,je,Xe,Me),Fe=new ec(j),Ie=new Es(V),Ze=new Ns(V,Ie),Le=new nc(V,Ie,Me,Ze),Re=new oc(V,Le,Ie,Ze,Me),qe=new ac(V,je,Pe),Ue=new Is(Ne),ze=new eu(j,Fe,Ae,je,Ze,Ue),Be=new Au(j,Ne),Ve=new au,He=new fu(Ae),Ke=new Ms(j,Fe,H,Re,p,s),We=new bu(j,Re,je),Qe=new ju(V,Me,je,H),Je=new Ps(V,Ae,Me),Ye=new rc(V,Ae,Me),Me.programs=ze.programs,j.capabilities=je,j.extensions=Ae,j.properties=Ne,j.renderLists=Ve,j.shadowMap=We,j.state=H,j.info=Me}m!==1009&&(te=new cc(m,t.width,t.height,o,r,i));let tt=new Du(j,V);this.xr=tt,this.getContext=function(){return V},this.getContextAttributes=function(){return V.getContextAttributes()},this.forceContextLoss=function(){let e=Ae.get(`WEBGL_lose_context`);e&&e.loseContext()},this.forceContextRestore=function(){let e=Ae.get(`WEBGL_lose_context`);e&&e.restoreContext()},this.getPixelRatio=function(){return ge},this.setPixelRatio=function(e){e!==void 0&&(ge=e,this.setSize(me,he,!1))},this.getSize=function(e){return e.set(me,he)},this.setSize=function(e,n,r=!0){tt.isPresenting?U(`WebGLRenderer: Can't change size while VR device is presenting.`):(me=e,he=n,t.width=Math.floor(e*ge),t.height=Math.floor(n*ge),r===!0&&(t.style.width=e+`px`,t.style.height=n+`px`),te!==null&&te.setSize(t.width,t.height),this.setViewport(0,0,e,n))},this.getDrawingBufferSize=function(e){return e.set(me*ge,he*ge).floor()},this.setDrawingBufferSize=function(e,n,r){me=e,he=n,ge=r,t.width=Math.floor(e*r),t.height=Math.floor(n*r),this.setViewport(0,0,e,n)},this.setEffects=function(e){if(m===1009)st(`WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.`);else{if(e){for(let t=0;t<e.length;t++)if(e[t].isOutputPass===!0){U(`WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.`);break}}te.setEffects(e||[])}},this.getCurrentViewport=function(e){return e.copy(ue)},this.getViewport=function(e){return e.copy(z)},this.setViewport=function(e,t,n,r){e.isVector4?z.set(e.x,e.y,e.z,e.w):z.set(e,t,n,r),H.viewport(ue.copy(z).multiplyScalar(Oe()).round())},this.getScissor=function(e){return e.copy(ve)},this.setScissor=function(e,t,n,r){e.isVector4?ve.set(e.x,e.y,e.z,e.w):ve.set(e,t,n,r),H.scissor(de.copy(ve).multiplyScalar(Oe()).round())},this.getScissorTest=function(){return ye},this.setScissorTest=function(e){H.setScissorTest(ye=e)},this.setOpaqueSort=function(e){R=e},this.setTransparentSort=function(e){_e=e},this.getClearColor=function(e){return e.copy(Ke.getClearColor())},this.setClearColor=function(){Ke.setClearColor(...arguments)},this.getClearAlpha=function(){return Ke.getClearAlpha()},this.setClearAlpha=function(){Ke.setClearAlpha(...arguments)},this.clear=function(e=!0,t=!0,n=!0){let r=0;if(e){let e=!1;if(I!==null){let t=I.texture.format;e=h.has(t)}if(e){let e=I.texture.type,t=g.has(e),n=Ke.getClearColor(),r=Ke.getClearAlpha(),i=n.r,a=n.g,o=n.b;t?(_[0]=i,_[1]=a,_[2]=o,_[3]=r,V.clearBufferuiv(V.COLOR,0,_)):(v[0]=i,v[1]=a,v[2]=o,v[3]=r,V.clearBufferiv(V.COLOR,0,v))}else r|=V.COLOR_BUFFER_BIT}t&&(r|=V.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),n&&(r|=V.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(0xffffffff)),r!==0&&V.clear(r)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(e){e.setRenderer(this),M=e},this.dispose=function(){t.removeEventListener(`webglcontextlost`,nt,!1),t.removeEventListener(`webglcontextrestored`,it,!1),t.removeEventListener(`webglcontextcreationerror`,ot,!1),Ke.dispose(),Ve.dispose(),He.dispose(),Pe.dispose(),Ne.dispose(),Fe.dispose(),Re.dispose(),Le.dispose(),Ze.dispose(),Qe.dispose(),ze.dispose(),tt.dispose(),tt.removeEventListener(`sessionstart`,ht),tt.removeEventListener(`sessionend`,gt),_t.stop()};function nt(e){e.preventDefault(),at(`WebGLRenderer: Context Lost.`),ne=!0}function it(){at(`WebGLRenderer: Context Restored.`),ne=!1;let e=Me.autoReset,t=We.enabled,n=We.autoUpdate,r=We.needsUpdate,i=We.type;et(),Me.autoReset=e,We.enabled=t,We.autoUpdate=n,We.needsUpdate=r,We.type=i}function ot(e){st(`WebGLRenderer: A WebGL context could not be created. Reason: `,e.statusMessage)}function ct(e){let t=e.target;t.removeEventListener(`dispose`,ct),ut(t)}function ut(e){dt(e),Ne.remove(e)}function dt(e){let t=Ne.get(e).programs;t!==void 0&&(t.forEach(function(e){ze.releaseProgram(e)}),e.isShaderMaterial&&ze.releaseShaderCache(e))}this.renderBufferDirect=function(e,t,n,r,i,a){t===null&&(t=Ee);let o=i.isMesh&&i.matrixWorld.determinantAffine()<0,s=Dt(e,t,n,r,i);H.setMaterial(r,o);let c=n.index,l=1;if(r.wireframe===!0){if(c=Le.getWireframeAttribute(n),c===void 0)return;l=2}let u=n.drawRange,d=n.attributes.position,f=u.start*l,p=(u.start+u.count)*l;a!==null&&(f=Math.max(f,a.start*l),p=Math.min(p,(a.start+a.count)*l)),c===null?d!=null&&(f=Math.max(f,0),p=Math.min(p,d.count)):(f=Math.max(f,0),p=Math.min(p,c.count));let m=p-f;if(m<0||m===1/0)return;Ze.setup(i,r,s,n,c);let h,g=Je;if(c!==null&&(h=Ie.get(c),g=Ye,g.setIndex(h)),i.isMesh)r.wireframe===!0?(H.setLineWidth(r.wireframeLinewidth*Oe()),g.setMode(V.LINES)):g.setMode(V.TRIANGLES);else if(i.isLine){let e=r.linewidth;e===void 0&&(e=1),H.setLineWidth(e*Oe()),i.isLineSegments?g.setMode(V.LINES):i.isLineLoop?g.setMode(V.LINE_LOOP):g.setMode(V.LINE_STRIP)}else i.isPoints?g.setMode(V.POINTS):i.isSprite&&g.setMode(V.TRIANGLES);if(i.isBatchedMesh){if(Ae.get(`WEBGL_multi_draw`))g.renderMultiDraw(i._multiDrawStarts,i._multiDrawCounts,i._multiDrawCount);else{let e=i._multiDrawStarts,t=i._multiDrawCounts,n=i._multiDrawCount,a=c?Ie.get(c).bytesPerElement:1,o=Ne.get(r).currentProgram.getUniforms();for(let r=0;r<n;r++)o.setValue(V,`_gl_DrawID`,r),g.render(e[r]/a,t[r])}}else if(i.isInstancedMesh)g.renderInstances(f,m,i.count);else if(n.isInstancedBufferGeometry){let e=n._maxInstanceCount===void 0?1/0:n._maxInstanceCount,t=Math.min(n.instanceCount,e);g.renderInstances(f,m,t)}else g.render(f,m)};function ft(e,t,n,r){M!==null&&e.isNodeMaterial&&M.setObject(r,e),Se===!0&&Ue.setState(e,n,!1),e.transparent===!0&&e.side===2&&e.forceSinglePass===!1?(e.side=1,e.needsUpdate=!0,Ct(e,t,r),e.side=0,e.needsUpdate=!0,Ct(e,t,r),e.side=2):Ct(e,t,r)}this.compile=function(e,t,n=null){n===null&&(n=e),M!==null&&M.renderStart(e,t,n),C=He.get(n),C.init(t),D.push(C),n.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(C.pushLight(e),e.castShadow&&C.pushShadow(e))}),e!==n&&e.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(C.pushLight(e),e.castShadow&&C.pushShadow(e))}),C.setupLights(),M!==null&&M.updateLights(C.state.lightsArray),Ce=this.localClippingEnabled,Se=Ue.init(this.clippingPlanes,Ce),Se===!0&&Ue.setGlobalState(this.clippingPlanes,t),M!==null&&We.render(C.state.shadowsArray,n,t);let r=new Set;return e.traverse(function(e){if(!(e.isMesh||e.isPoints||e.isLine||e.isSprite))return;let i=e.material;if(i){if(Array.isArray(i))for(let a=0;a<i.length;a++){let o=i[a];ft(o,n,t,e),r.add(o)}else ft(i,n,t,e),r.add(i)}}),C=D.pop(),M!==null&&M.renderEnd(),r},this.compileAsync=function(e,t,n=null){let r=this.compile(e,t,n);return new Promise(t=>{function n(){r.forEach(function(e){let t=Ne.get(e).currentProgram;(t===void 0||t.isReady())&&r.delete(e)}),r.size===0?t(e):setTimeout(n,10)}Ae.get(`KHR_parallel_shader_compile`)===null?setTimeout(n,10):n()})};let pt=null;function mt(e){pt&&pt(e)}function ht(){_t.stop()}function gt(){_t.start()}let _t=new Ts;_t.setAnimationLoop(mt),typeof self<`u`&&_t.setContext(self),this.setAnimationLoop=function(e){pt=e,tt.setAnimationLoop(e),e===null?_t.stop():_t.start()},tt.addEventListener(`sessionstart`,ht),tt.addEventListener(`sessionend`,gt),this.render=function(e,t){if(t!==void 0&&t.isCamera!==!0){st(`WebGLRenderer.render: camera is not an instance of THREE.Camera.`);return}if(ne===!0)return;M!==null&&M.renderStart(e,t);let n=tt.enabled===!0&&tt.isPresenting===!0,r=te!==null&&(I===null||n)&&te.begin(j,I);if(e.matrixWorldAutoUpdate===!0&&e.updateMatrixWorld(),t.parent===null&&t.matrixWorldAutoUpdate===!0&&t.updateMatrixWorld(),tt.enabled===!0&&tt.isPresenting===!0&&(te===null||te.isCompositing()===!1)&&(tt.cameraAutoUpdate===!0&&tt.updateCamera(t),t=tt.getCamera()),e.isScene===!0&&e.onBeforeRender(j,e,t,I),C=He.get(e,D.length),C.init(t),C.state.textureUnits=Pe.getTextureUnits(),D.push(C),B.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),t.isArrayCamera?xe.setFromArrayCamera(t):be.setFromProjectionMatrix(B,$e,t.reversedDepth),Ce=this.localClippingEnabled,Se=Ue.init(this.clippingPlanes,Ce),S=Ve.get(e,T.length),S.init(),T.push(S),this.info.render.frame++,tt.enabled===!0&&tt.isPresenting===!0){let e=j.xr.getDepthSensingMesh();e!==null&&vt(e,t,-1/0,j.sortObjects)}vt(e,t,0,j.sortObjects),S.finish(),M!==null&&M.updateLights(C.state.lightsArray),j.sortObjects===!0&&S.sort(R,_e),De=tt.enabled===!1||tt.isPresenting===!1||tt.hasDepthSensing()===!1,De&&Ke.addToRenderList(S,e),this.info.autoReset===!0&&this.info.reset(),Se===!0&&Ue.beginShadows();let i=C.state.shadowsArray;if(We.render(i,e,t),Se===!0&&Ue.endShadows(),(r&&te.hasRenderPass())===!1){let n=S.opaque,r=S.transmissive;if(C.setupLights(),t.isArrayCamera){let i=t.cameras;if(r.length>0)for(let t=0,a=i.length;t<a;t++)bt(n,r,e,i[t]);De&&Ke.render(e);for(let t=0,n=i.length;t<n;t++){let n=i[t];yt(S,e,n,n.viewport)}}else r.length>0&&bt(n,r,e,t),De&&Ke.render(e),yt(S,e,t)}I!==null&&F===0&&(Pe.updateMultisampleRenderTarget(I),Pe.updateRenderTargetMipmap(I)),r&&te.end(j),e.isScene===!0&&e.onAfterRender(j,e,t),Ze.resetDefaultState(),ce=-1,le=null,D.pop(),D.length>0?(C=D[D.length-1],Pe.setTextureUnits(C.state.textureUnits),Se===!0&&Ue.setGlobalState(j.clippingPlanes,C.state.camera)):C=null,T.pop(),S=T.length>0?T[T.length-1]:null,M!==null&&M.renderEnd()};function vt(e,t,n,r){if(e.visible===!1)return;if(e.layers.test(t.layers)){if(e.isGroup)n=e.renderOrder;else if(e.isLOD)e.autoUpdate===!0&&e.update(t);else if(e.isLight)C.pushLight(e),e.castShadow&&C.pushShadow(e);else if(e.isSprite){let i=t.isArrayCamera?xe:be;if(!e.frustumCulled||e.intersectsFrustum(i)){r&&Te.setFromMatrixPosition(e.matrixWorld).applyMatrix4(B);let i=Re.update(e),a=e.material;a.visible&&S.push(e,i,a,n,Te.z,null,t)}}else if(e.isMesh||e.isLine||e.isPoints){let i=t.isArrayCamera?xe:be;if(!e.frustumCulled||e.intersectsFrustum(i)){let i=Re.update(e),a=e.material;if(r&&(e.boundingSphere===void 0?(i.boundingSphere===null&&i.computeBoundingSphere(),Te.copy(i.boundingSphere.center)):(e.boundingSphere===null&&e.computeBoundingSphere(),Te.copy(e.boundingSphere.center)),Te.applyMatrix4(e.matrixWorld).applyMatrix4(B)),Array.isArray(a)){let r=i.groups;for(let o=0,s=r.length;o<s;o++){let s=r[o],c=a[s.materialIndex];c&&c.visible&&S.push(e,i,c,n,Te.z,s,t)}}else a.visible&&S.push(e,i,a,n,Te.z,null,t)}}}let i=e.children;for(let e=0,a=i.length;e<a;e++)vt(i[e],t,n,r)}function yt(e,t,n,r){let{opaque:i,transmissive:a,transparent:o}=e;C.setupLightsView(n),Se===!0&&Ue.setGlobalState(j.clippingPlanes,n),r&&H.viewport(ue.copy(r)),i.length>0&&xt(i,t,n),a.length>0&&xt(a,t,n),o.length>0&&xt(o,t,n),H.buffers.depth.setTest(!0),H.buffers.depth.setMask(!0),H.buffers.color.setMask(!0),H.setPolygonOffset(!1)}function bt(e,t,n,r){if((n.isScene===!0?n.overrideMaterial:null)!==null)return;if(C.state.transmissionRenderTarget[r.id]===void 0){let e=Ae.has(`EXT_color_buffer_half_float`)||Ae.has(`EXT_color_buffer_float`);C.state.transmissionRenderTarget[r.id]=new Wt(1,1,{generateMipmaps:!0,type:e?O:x,minFilter:b,samples:Math.max(4,je.samples),stencilBuffer:i,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:jt.workingColorSpace})}let a=C.state.transmissionRenderTarget[r.id],o=r.viewport||ue;a.setSize(o.z*j.transmissionResolutionScale,o.w*j.transmissionResolutionScale);let s=j.getRenderTarget(),c=j.getActiveCubeFace(),l=j.getActiveMipmapLevel();j.setRenderTarget(a),j.getClearColor(pe),L=j.getClearAlpha(),L<1&&j.setClearColor(0xffffff,.5),j.clear(),De&&Ke.render(n);let u=j.toneMapping;j.toneMapping=0;let d=r.viewport;if(r.viewport!==void 0&&(r.viewport=void 0),C.setupLightsView(r),Se===!0&&Ue.setGlobalState(j.clippingPlanes,r),xt(e,n,r),Pe.updateMultisampleRenderTarget(a),Pe.updateRenderTargetMipmap(a),Ae.has(`WEBGL_multisampled_render_to_texture`)===!1){let e=!1;for(let i=0,a=t.length;i<a;i++){let{object:a,geometry:o,material:s,group:c}=t[i];if(s.side===2&&a.layers.test(r.layers)){let t=s.side;s.side=1,s.needsUpdate=!0,St(a,n,r,o,s,c),s.side=t,s.needsUpdate=!0,e=!0}}e===!0&&(Pe.updateMultisampleRenderTarget(a),Pe.updateRenderTargetMipmap(a))}j.setRenderTarget(s,c,l),j.setClearColor(pe,L),d!==void 0&&(r.viewport=d),j.toneMapping=u}function xt(e,t,n){let r=t.isScene===!0?t.overrideMaterial:null;for(let i=0,a=e.length;i<a;i++){let a=e[i],{object:o,geometry:s,group:c}=a,l=a.material;l.allowOverride===!0&&r!==null&&(l=r),o.layers.test(n.layers)&&St(o,t,n,s,l,c)}}function St(e,t,n,r,i,a){M!==null&&i.isNodeMaterial&&M.setObject(e,i),e.onBeforeRender(j,t,n,r,i,a),e.modelViewMatrix.multiplyMatrices(n.matrixWorldInverse,e.matrixWorld),e.normalMatrix.getNormalMatrix(e.modelViewMatrix),i.onBeforeRender(j,t,n,r,e,a),i.transparent===!0&&i.side===2&&i.forceSinglePass===!1?(i.side=1,i.needsUpdate=!0,j.renderBufferDirect(n,t,r,i,e,a),i.side=0,i.needsUpdate=!0,j.renderBufferDirect(n,t,r,i,e,a),i.side=2):j.renderBufferDirect(n,t,r,i,e,a),e.onAfterRender(j,t,n,r,i,a)}function W(e){let t=0;for(let n of e)n.texture!==null&&t++;return t}function Ct(e,t,n){t.isScene!==!0&&(t=Ee);let r=Ne.get(e),i=C.state.lights,a=C.state.shadowsArray,o=i.state.version,s=ze.getParameters(e,i.state,a,t,n,C.state.lightProbeGridArray),c=ze.getProgramCacheKey(s),l=r.programs;r.environment=e.isMeshStandardMaterial||e.isMeshLambertMaterial||e.isMeshPhongMaterial?t.environment:null,r.fog=t.fog;let u=e.isMeshStandardMaterial||e.isMeshLambertMaterial&&!e.envMap||e.isMeshPhongMaterial&&!e.envMap;r.envMap=Fe.get(e.envMap||r.environment,u),r.envMapRotation=r.environment!==null&&e.envMap===null?t.environmentRotation:e.envMapRotation,l===void 0&&(e.addEventListener(`dispose`,ct),l=new Map,r.programs=l,r.programVariants=new Map);let d=l.get(c);if(d!==void 0){if(r.currentProgram===d&&r.lightsStateVersion===o)return Et(e,s),d}else s.uniforms=ze.getUniforms(e),M!==null&&e.isNodeMaterial&&M.build(e,n,s),e.onBeforeCompile(s,j),d=ze.acquireProgram(s,c),l.set(c,d),r.uniforms=s.uniforms;let f=r.uniforms;return(!e.isShaderMaterial&&!e.isRawShaderMaterial||e.clipping===!0)&&(f.clippingPlanes=Ue.uniform),Et(e,s),r.needsLights=kt(e),r.lightsStateVersion=o,r.needsLights&&(f.ambientLightColor.value=i.state.ambient,f.lightProbe.value=i.state.probe,f.sunLights.value=i.state.sun,f.sunLightShadows.value=i.state.sunShadow,f.directionalLights.value=i.state.directional,f.directionalLightShadows.value=i.state.directionalShadow,f.spotLights.value=i.state.spot,f.spotLightShadows.value=i.state.spotShadow,f.rectAreaLights.value=i.state.rectArea,f.ltc_1.value=i.state.rectAreaLTC1,f.ltc_2.value=i.state.rectAreaLTC2,f.pointLights.value=i.state.point,f.pointLightShadows.value=i.state.pointShadow,f.hemisphereLights.value=i.state.hemi,f.sunShadowMatrix.value=i.state.sunShadowMatrix,f.sunShadowCascade.value=i.state.sunShadowCascade,f.directionalShadowMatrix.value=i.state.directionalShadowMatrix,f.spotLightMatrix.value=i.state.spotLightMatrix,f.spotLightMap.value=i.state.spotLightMap,f.pointShadowMatrix.value=i.state.pointShadowMatrix),r.numLightProbeGrids=W(C.state.lightProbeGridArray),r.currentProgram=d,r.uniformsList=null,d}function wt(e,t,n,r,i){let a=Ne.get(e),o=a.currentProgram.id+`,`+r+`,`+i,s=a.programVariants.get(o);return s===void 0?(s=Ct(e,t,n),a.programVariants.set(o,s)):(a.currentProgram=s,a.uniformsList=null,a.outputColorSpace=r,a.toneMapping=i),s}function Tt(e){if(e.uniformsList===null){let t=e.currentProgram.getUniforms();e.uniformsList=_l.seqWithValue(t.seq,e.uniforms)}return e.uniformsList}function Et(e,t){let n=Ne.get(e);n.outputColorSpace=t.outputColorSpace,n.batching=t.batching,n.batchingColor=t.batchingColor,n.instancing=t.instancing,n.instancingColor=t.instancingColor,n.instancingMorph=t.instancingMorph,n.skinning=t.skinning,n.morphTargets=t.morphTargets,n.morphNormals=t.morphNormals,n.morphColors=t.morphColors,n.morphTargetsCount=t.morphTargetsCount,n.numClippingPlanes=t.numClippingPlanes,n.numIntersection=t.numClipIntersection,n.vertexAlphas=t.vertexAlphas,n.vertexTangents=t.vertexTangents,n.toneMapping=t.toneMapping}function Dt(e,t,n,r,i){t.isScene!==!0&&(t=Ee),Pe.resetTextureUnits();let a=t.fog,o=r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial?t.environment:null,s=I===null?j.outputColorSpace:I.isXRRenderTarget===!0?I.texture.colorSpace:jt.workingColorSpace,c=r.isMeshStandardMaterial||r.isMeshLambertMaterial&&!r.envMap||r.isMeshPhongMaterial&&!r.envMap,l=Fe.get(r.envMap||o,c),u=r.vertexColors===!0&&!!n.attributes.color&&n.attributes.color.itemSize===4,d=!!n.attributes.tangent&&(!!r.normalMap||r.anisotropy>0),f=!!n.morphAttributes.position,p=!!n.morphAttributes.normal,m=!!n.morphAttributes.color,h=0;r.toneMapped&&(I===null||I.isXRRenderTarget===!0)&&(h=j.toneMapping);let g=n.morphAttributes.position||n.morphAttributes.normal||n.morphAttributes.color,_=g===void 0?0:g.length,v=Ne.get(r),b=C.state.lights;if(Se===!0&&(Ce===!0||e!==le)){let t=e===le&&r.id===ce;Ue.setState(r,e,t)}let x=!1,S=!1;r.version===v.__version?v.needsLights&&v.lightsStateVersion!==b.state.version||i.isBatchedMesh&&v.batching===!1||!i.isBatchedMesh&&v.batching===!0||i.isBatchedMesh&&v.batchingColor===!0&&i._colorsTexture===null||i.isBatchedMesh&&v.batchingColor===!1&&i._colorsTexture!==null||i.isInstancedMesh&&v.instancing===!1||!i.isInstancedMesh&&v.instancing===!0||i.isSkinnedMesh&&v.skinning===!1||!i.isSkinnedMesh&&v.skinning===!0||i.isInstancedMesh&&v.instancingColor===!0&&i.instanceColor===null||i.isInstancedMesh&&v.instancingColor===!1&&i.instanceColor!==null||i.isInstancedMesh&&v.instancingMorph===!0&&i.morphTexture===null||i.isInstancedMesh&&v.instancingMorph===!1&&i.morphTexture!==null?x=!0:v.envMap===l?r.fog===!0&&v.fog!==a||v.numClippingPlanes!==void 0&&(v.numClippingPlanes!==Ue.numPlanes||v.numIntersection!==Ue.numIntersection)?x=!0:v.vertexAlphas===u&&v.vertexTangents===d&&v.morphTargets===f&&v.morphNormals===p&&v.morphColors===m&&v.morphTargetsCount===_&&v.numLightProbeGrids===W(C.state.lightProbeGridArray)?(v.outputColorSpace!==s||v.toneMapping!==h)&&(S=!0):x=!0:x=!0:(x=!0,v.__version=r.version);let w=v.currentProgram;(x===!0||S===!0)&&(w=S===!0?wt(r,t,i,s,h):Ct(r,t,i),M&&r.isNodeMaterial&&M.onUpdateProgram(r,w,v));let T=!1,E=!1,D=!1,O=w.getUniforms(),k=v.uniforms;if(H.useProgram(w.program)&&(T=!0,E=!0,D=!0),r.id!==ce&&(ce=r.id,E=!0),T||le!==e){H.buffers.depth.getReversed()&&e.reversedDepth!==!0&&(e._reversedDepth=!0,e.updateProjectionMatrix()),O.setValue(V,`projectionMatrix`,e.projectionMatrix),O.setValue(V,`viewMatrix`,e.matrixWorldInverse);let t=O.map.cameraPosition;t!==void 0&&t.setValue(V,we.setFromMatrixPosition(e.matrixWorld)),je.logarithmicDepthBuffer&&O.setValue(V,`logDepthBufFC`,2/(Math.log(e.far+1)/Math.LN2)),(r.isMeshPhongMaterial||r.isMeshToonMaterial||r.isMeshLambertMaterial||r.isMeshBasicMaterial||r.isMeshStandardMaterial||r.isShaderMaterial)&&O.setValue(V,`isOrthographic`,e.isOrthographicCamera===!0),le!==e&&(le=e,E=!0,D=!0)}if(v.needsLights&&(b.state.sunShadowMap.length>0&&O.setValue(V,`sunShadowMap`,b.state.sunShadowMap,Pe),b.state.directionalShadowMap.length>0&&O.setValue(V,`directionalShadowMap`,b.state.directionalShadowMap,Pe),b.state.spotShadowMap.length>0&&O.setValue(V,`spotShadowMap`,b.state.spotShadowMap,Pe),b.state.pointShadowMap.length>0&&O.setValue(V,`pointShadowMap`,b.state.pointShadowMap,Pe)),i.isSkinnedMesh){O.setOptional(V,i,`bindMatrix`),O.setOptional(V,i,`bindMatrixInverse`);let e=i.skeleton;e&&(e.boneTexture===null&&e.computeBoneTexture(),O.setValue(V,`boneTexture`,e.boneTexture,Pe))}i.isBatchedMesh&&(O.setOptional(V,i,`batchingTexture`),O.setValue(V,`batchingTexture`,i._matricesTexture,Pe),O.setOptional(V,i,`batchingIdTexture`),O.setValue(V,`batchingIdTexture`,i._indirectTexture,Pe),O.setOptional(V,i,`batchingColorTexture`),i._colorsTexture!==null&&O.setValue(V,`batchingColorTexture`,i._colorsTexture,Pe));let A=n.morphAttributes;if((A.position!==void 0||A.normal!==void 0||A.color!==void 0)&&qe.update(i,n,w),(E||v.receiveShadow!==i.receiveShadow)&&(v.receiveShadow=i.receiveShadow,O.setValue(V,`receiveShadow`,i.receiveShadow)),(r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial)&&r.envMap===null&&t.environment!==null&&(k.envMapIntensity.value=t.environmentIntensity),k.dfgLUT!==void 0&&(k.dfgLUT.value=Pu()),E){if(O.setValue(V,`toneMappingExposure`,j.toneMappingExposure),v.needsLights&&Ot(k,D),a&&r.fog===!0&&Be.refreshFogUniforms(k,a),Be.refreshMaterialUniforms(k,r,ge,he,C.state.transmissionRenderTarget[e.id]),v.needsLights&&v.numLightProbeGrids>0){let e=y,t=0;for(let n of C.state.lightProbeGridArray)n.texture!==null&&(e.textures[t]=n.texture,e.min[t]=n.boundingBox.min,e.max[t]=n.boundingBox.max,e.resolution[t]=n.resolution,t++);for(let n in e)e[n].length=t;k.probesSH.value=e.textures,k.probesMin.value=e.min,k.probesMax.value=e.max,k.probesResolution.value=e.resolution}_l.upload(V,Tt(v),k,Pe)}if(r.isShaderMaterial&&r.uniformsNeedUpdate===!0&&(_l.upload(V,Tt(v),k,Pe),r.uniformsNeedUpdate=!1),r.isSpriteMaterial&&O.setValue(V,`center`,i.center),O.setValue(V,`modelViewMatrix`,i.modelViewMatrix),O.setValue(V,`normalMatrix`,i.normalMatrix),O.setValue(V,`modelMatrix`,i.matrixWorld),r.uniformsGroups!==void 0){let e=r.uniformsGroups;for(let t=0,n=e.length;t<n;t++){let n=e[t];Qe.update(n,w),Qe.bind(n,w)}}return w}function Ot(e,t){e.ambientLightColor.needsUpdate=t,e.lightProbe.needsUpdate=t,e.sunLights.needsUpdate=t,e.sunLightShadows.needsUpdate=t,e.directionalLights.needsUpdate=t,e.directionalLightShadows.needsUpdate=t,e.pointLights.needsUpdate=t,e.pointLightShadows.needsUpdate=t,e.spotLights.needsUpdate=t,e.spotLightShadows.needsUpdate=t,e.rectAreaLights.needsUpdate=t,e.hemisphereLights.needsUpdate=t}function kt(e){return e.isMeshLambertMaterial||e.isMeshToonMaterial||e.isMeshPhongMaterial||e.isMeshStandardMaterial||e.isShadowMaterial||e.isShaderMaterial&&e.lights===!0}this.getActiveCubeFace=function(){return P},this.getActiveMipmapLevel=function(){return F},this.getRenderTarget=function(){return I},this.setRenderTargetTextures=function(e,t,n){let r=Ne.get(e);r.__autoAllocateDepthBuffer=e.resolveDepthBuffer===!1,r.__autoAllocateDepthBuffer===!1&&(r.__useRenderToTexture=!1),Ne.get(e.texture).__webglTexture=t,Ne.get(e.depthTexture).__webglTexture=r.__autoAllocateDepthBuffer?void 0:n,r.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(e,t){let n=Ne.get(e);n.__webglFramebuffer=t,n.__useDefaultFramebuffer=t===void 0},this.setRenderTarget=function(e,t=0,n=0){I=e,P=t,F=n;let r=null,i=!1,a=!1;if(e){let o=Ne.get(e);if(o.__useDefaultFramebuffer!==void 0){H.bindFramebuffer(V.FRAMEBUFFER,o.__webglFramebuffer),ue.copy(e.viewport),de.copy(e.scissor),fe=e.scissorTest,H.viewport(ue),H.scissor(de),H.setScissorTest(fe),ce=-1;return}if(o.__webglFramebuffer===void 0)Pe.setupRenderTarget(e);else if(o.__hasExternalTextures)Pe.rebindTextures(e,Ne.get(e.texture).__webglTexture,Ne.get(e.depthTexture).__webglTexture);else if(e.depthBuffer){let t=e.depthTexture;if(o.__boundDepthTexture!==t){if(t!==null&&Ne.has(t)&&(e.width!==t.image.width||e.height!==t.image.height))throw Error(`THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.`);Pe.setupDepthRenderbuffer(e)}}let s=e.texture;(s.isData3DTexture||s.isDataArrayTexture||s.isCompressedArrayTexture)&&(a=!0);let c=Ne.get(e).__webglFramebuffer;e.isWebGLCubeRenderTarget?(r=Array.isArray(c[t])?c[t][n]:c[t],i=!0):r=e.samples>0&&Pe.useMultisampledRTT(e)===!1?Ne.get(e).__webglMultisampledFramebuffer:Array.isArray(c)?c[n]:c,ue.copy(e.viewport),de.copy(e.scissor),fe=e.scissorTest}else ue.copy(z).multiplyScalar(ge).floor(),de.copy(ve).multiplyScalar(ge).floor(),fe=ye;if(n!==0&&(r=N),H.bindFramebuffer(V.FRAMEBUFFER,r)&&H.drawBuffers(e,r),H.viewport(ue),H.scissor(de),H.setScissorTest(fe),i){let r=Ne.get(e.texture);V.framebufferTexture2D(V.FRAMEBUFFER,V.COLOR_ATTACHMENT0,V.TEXTURE_CUBE_MAP_POSITIVE_X+t,r.__webglTexture,n)}else if(a){let r=t;for(let t=0;t<e.textures.length;t++){let i=Ne.get(e.textures[t]);V.framebufferTextureLayer(V.FRAMEBUFFER,V.COLOR_ATTACHMENT0+t,i.__webglTexture,n,r)}}else if(e!==null&&n!==0){let t=Ne.get(e.texture);V.framebufferTexture2D(V.FRAMEBUFFER,V.COLOR_ATTACHMENT0,V.TEXTURE_2D,t.__webglTexture,n)}ce=-1};function At(e){let t=Ne.get(e);return(t.__readFormat!==e.format||t.__readType!==e.type)&&(t.__readFormat=e.format,t.__readType=e.type,t.__formatReadable=je.textureFormatReadable(e.format),t.__typeReadable=je.textureTypeReadable(e.type)),t}this.readRenderTargetPixels=function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget)){st(`WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);return}let c=Ne.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o],Array.isArray(c)&&(c=c[0])),c){H.bindFramebuffer(V.FRAMEBUFFER,c);try{let o=e.textures[s],c=o.format,l=o.type;e.textures.length>1&&V.readBuffer(V.COLOR_ATTACHMENT0+s);let u=At(o);if(u.__formatReadable===!1){st(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.`);return}if(u.__typeReadable===!1){st(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.`);return}t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i&&V.readPixels(t,n,r,i,Xe.convert(c),Xe.convert(l),a)}finally{let e=I===null?null:Ne.get(I).__webglFramebuffer;H.bindFramebuffer(V.FRAMEBUFFER,e)}}},this.readRenderTargetPixelsAsync=async function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget))throw Error(`THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);let c=Ne.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o],Array.isArray(c)&&(c=c[0])),c){if(t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i){H.bindFramebuffer(V.FRAMEBUFFER,c);let o=e.textures[s],l=o.format,u=o.type;e.textures.length>1&&V.readBuffer(V.COLOR_ATTACHMENT0+s);let d=At(o);if(d.__formatReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.`);if(d.__typeReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.`);let f=V.createBuffer();V.bindBuffer(V.PIXEL_PACK_BUFFER,f),V.bufferData(V.PIXEL_PACK_BUFFER,a.byteLength,V.STREAM_READ),V.readPixels(t,n,r,i,Xe.convert(l),Xe.convert(u),0),V.bindBuffer(V.PIXEL_PACK_BUFFER,null);let p=I===null?null:Ne.get(I).__webglFramebuffer;H.bindFramebuffer(V.FRAMEBUFFER,p);let m=V.fenceSync(V.SYNC_GPU_COMMANDS_COMPLETE,0);return V.flush(),await lt(V,m,4),V.bindBuffer(V.PIXEL_PACK_BUFFER,f),V.getBufferSubData(V.PIXEL_PACK_BUFFER,0,a),V.bindBuffer(V.PIXEL_PACK_BUFFER,null),V.deleteBuffer(f),V.deleteSync(m),a}throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.`)}},this.copyFramebufferToTexture=function(e,t=null,n=0){let r=2**-n,i=Math.floor(e.image.width*r),a=Math.floor(e.image.height*r),o=t===null?0:t.x,s=t===null?0:t.y;Pe.setTexture2D(e,0),V.copyTexSubImage2D(V.TEXTURE_2D,n,0,0,o,s,i,a),H.unbindTexture()},this.copyTextureToTexture=function(e,t,n=null,r=null,i=0,a=0){let o,s,c,l,u,d,f,p,m,h=e.isCompressedTexture?e.mipmaps[a]:e.image;if(n!==null)o=n.max.x-n.min.x,s=n.max.y-n.min.y,c=n.isBox3?n.max.z-n.min.z:1,l=n.min.x,u=n.min.y,d=n.isBox3?n.min.z:0;else{let t=2**-i;o=Math.floor(h.width*t),s=Math.floor(h.height*t),c=e.isDataArrayTexture?h.depth:e.isData3DTexture?Math.floor(h.depth*t):1,l=0,u=0,d=0}r===null?(f=0,p=0,m=0):(f=r.x,p=r.y,m=r.z);let g=Xe.convert(t.format),_=Xe.convert(t.type),v;t.isData3DTexture?(Pe.setTexture3D(t,0),v=V.TEXTURE_3D):t.isDataArrayTexture||t.isCompressedArrayTexture?(Pe.setTexture2DArray(t,0),v=V.TEXTURE_2D_ARRAY):(Pe.setTexture2D(t,0),v=V.TEXTURE_2D),H.activeTexture(V.TEXTURE0),H.pixelStorei(V.UNPACK_FLIP_Y_WEBGL,t.flipY),H.pixelStorei(V.UNPACK_PREMULTIPLY_ALPHA_WEBGL,t.premultiplyAlpha),H.pixelStorei(V.UNPACK_ALIGNMENT,t.unpackAlignment);let y=H.getParameter(V.UNPACK_ROW_LENGTH),b=H.getParameter(V.UNPACK_IMAGE_HEIGHT),x=H.getParameter(V.UNPACK_SKIP_PIXELS),S=H.getParameter(V.UNPACK_SKIP_ROWS),C=H.getParameter(V.UNPACK_SKIP_IMAGES);H.pixelStorei(V.UNPACK_ROW_LENGTH,h.width),H.pixelStorei(V.UNPACK_IMAGE_HEIGHT,h.height),H.pixelStorei(V.UNPACK_SKIP_PIXELS,l),H.pixelStorei(V.UNPACK_SKIP_ROWS,u),H.pixelStorei(V.UNPACK_SKIP_IMAGES,d);let w=e.isDataArrayTexture||e.isData3DTexture,T=t.isDataArrayTexture||t.isData3DTexture;if(e.isDepthTexture){let n=Ne.get(e),r=Ne.get(t),h=Ne.get(n.__renderTarget),g=Ne.get(r.__renderTarget);H.bindFramebuffer(V.READ_FRAMEBUFFER,h.__webglFramebuffer),H.bindFramebuffer(V.DRAW_FRAMEBUFFER,g.__webglFramebuffer);for(let n=0;n<c;n++)w&&(V.framebufferTextureLayer(V.READ_FRAMEBUFFER,V.COLOR_ATTACHMENT0,Ne.get(e).__webglTexture,i,d+n),V.framebufferTextureLayer(V.DRAW_FRAMEBUFFER,V.COLOR_ATTACHMENT0,Ne.get(t).__webglTexture,a,m+n)),V.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,V.DEPTH_BUFFER_BIT,V.NEAREST);H.bindFramebuffer(V.READ_FRAMEBUFFER,null),H.bindFramebuffer(V.DRAW_FRAMEBUFFER,null)}else if(i!==0||e.isRenderTargetTexture||Ne.has(e)){let n=Ne.get(e),r=Ne.get(t);H.bindFramebuffer(V.READ_FRAMEBUFFER,re),H.bindFramebuffer(V.DRAW_FRAMEBUFFER,ie);for(let e=0;e<c;e++)w?V.framebufferTextureLayer(V.READ_FRAMEBUFFER,V.COLOR_ATTACHMENT0,n.__webglTexture,i,d+e):V.framebufferTexture2D(V.READ_FRAMEBUFFER,V.COLOR_ATTACHMENT0,V.TEXTURE_2D,n.__webglTexture,i),T?V.framebufferTextureLayer(V.DRAW_FRAMEBUFFER,V.COLOR_ATTACHMENT0,r.__webglTexture,a,m+e):V.framebufferTexture2D(V.DRAW_FRAMEBUFFER,V.COLOR_ATTACHMENT0,V.TEXTURE_2D,r.__webglTexture,a),i===0?T?V.copyTexSubImage3D(v,a,f,p,m+e,l,u,o,s):V.copyTexSubImage2D(v,a,f,p,l,u,o,s):V.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,V.COLOR_BUFFER_BIT,V.NEAREST);H.bindFramebuffer(V.READ_FRAMEBUFFER,null),H.bindFramebuffer(V.DRAW_FRAMEBUFFER,null)}else T?e.isDataTexture||e.isData3DTexture?V.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h.data):t.isCompressedArrayTexture?V.compressedTexSubImage3D(v,a,f,p,m,o,s,c,g,h.data):V.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h):e.isDataTexture?V.texSubImage2D(V.TEXTURE_2D,a,f,p,o,s,g,_,h.data):e.isCompressedTexture?V.compressedTexSubImage2D(V.TEXTURE_2D,a,f,p,h.width,h.height,g,h.data):V.texSubImage2D(V.TEXTURE_2D,a,f,p,o,s,g,_,h);H.pixelStorei(V.UNPACK_ROW_LENGTH,y),H.pixelStorei(V.UNPACK_IMAGE_HEIGHT,b),H.pixelStorei(V.UNPACK_SKIP_PIXELS,x),H.pixelStorei(V.UNPACK_SKIP_ROWS,S),H.pixelStorei(V.UNPACK_SKIP_IMAGES,C),a===0&&t.generateMipmaps===!0&&t.mipmapsAutoUpdate===!0&&V.generateMipmap(v),H.unbindTexture()},this.initRenderTarget=function(e){Ne.get(e).__webglFramebuffer===void 0&&Pe.setupRenderTarget(e)},this.initTexture=function(e){e.isCubeTexture?Pe.setTextureCube(e,0):e.isData3DTexture?Pe.setTexture3D(e,0):e.isDataArrayTexture||e.isCompressedArrayTexture?Pe.setTexture2DArray(e,0):Pe.setTexture2D(e,0),H.unbindTexture()},this.resetState=function(){P=0,F=0,I=null,H.reset(),Ze.reset()},typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}get coordinateSystem(){return $e}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=jt._getDrawingBufferColorSpace(e),t.unpackColorSpace=jt._getUnpackColorSpace()}},Iu=`
in vec3 position;
out vec2 vUv;
void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`,Lu=`
precision highp float;
uniform sampler2D tSrc; uniform vec2 texel; uniform float threshold; uniform float knee;
in vec2 vUv; out vec4 o;
void main(){
  vec3 c = texture(tSrc, vUv + texel * vec2(-1.0,-1.0)).rgb + texture(tSrc, vUv + texel * vec2(1.0,-1.0)).rgb
         + texture(tSrc, vUv + texel * vec2(-1.0, 1.0)).rgb + texture(tSrc, vUv + texel * vec2(1.0, 1.0)).rgb;
  c = min(c * 0.25, vec3(14.0));
  float br = max(c.r, max(c.g, c.b));
  float soft = clamp(br - threshold + knee, 0.0, 2.0 * knee);
  soft = soft * soft / (4.0 * knee + 1e-4);
  float k = max(soft, br - threshold) / max(br, 1e-4);
  o = vec4(c * k, 1.0);
}`,Ru=`
precision highp float;
uniform sampler2D tSrc; uniform vec2 texel;
in vec2 vUv; out vec4 o;
void main(){
  vec3 c = texture(tSrc, vUv).rgb * 4.0;
  c += texture(tSrc, vUv + texel * vec2(-1.0,-1.0)).rgb;
  c += texture(tSrc, vUv + texel * vec2( 1.0,-1.0)).rgb;
  c += texture(tSrc, vUv + texel * vec2(-1.0, 1.0)).rgb;
  c += texture(tSrc, vUv + texel * vec2( 1.0, 1.0)).rgb;
  o = vec4(c * 0.125, 1.0);
}`,zu=`
precision highp float;
uniform sampler2D tSrc; uniform sampler2D tAdd; uniform vec2 texel; uniform float spread;
in vec2 vUv; out vec4 o;
void main(){
  vec2 h = texel * spread;
  vec3 c = texture(tSrc, vUv + vec2(-h.x * 2.0, 0.0)).rgb + texture(tSrc, vUv + vec2(h.x * 2.0, 0.0)).rgb
         + texture(tSrc, vUv + vec2(0.0, -h.y * 2.0)).rgb + texture(tSrc, vUv + vec2(0.0, h.y * 2.0)).rgb;
  c += (texture(tSrc, vUv + vec2(-h.x, h.y)).rgb + texture(tSrc, vUv + vec2(h.x, h.y)).rgb
      + texture(tSrc, vUv + vec2(-h.x, -h.y)).rgb + texture(tSrc, vUv + vec2(h.x, -h.y)).rgb) * 2.0;
  o = vec4(c / 12.0 + texture(tAdd, vUv).rgb, 1.0);
}`,Bu=`
precision highp float;
uniform sampler2D tScene; uniform sampler2D tBloom; uniform sampler2D tDof; uniform float dof;
uniform vec2 res; uniform float time;
uniform float bloom, exposure, vig, grain, sat, contrast, ca, focus, flash;
uniform vec3 shadowTint, highTint, flashColor;
uniform vec3 iris; // center.xy (uv), radius (in screen heights); radius > 2 = off
in vec2 vUv; out vec4 o;
vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main(){
  vec2 uv = vUv; vec2 d = uv - 0.5;
  float asp = res.x / res.y;
  vec3 col;
  if (ca > 0.0001) {
    vec2 k = d * dot(d, d) * ca;
    col = vec3(texture(tScene, uv + k).r, texture(tScene, uv).g, texture(tScene, uv - k).b);
  } else col = texture(tScene, uv).rgb;
  if (dof > 0.001) { vec4 b = texture(tDof, uv); col = mix(col, b.rgb, smoothstep(0.02, 0.55, b.a) * dof); }
  col += texture(tBloom, uv).rgb * bloom;
  col *= exposure;
  vec2 vd = d * vec2(mix(1.0, asp, 0.5), 1.0);
  float r2 = dot(vd, vd);
  col *= mix(1.0, smoothstep(0.62, 0.05, r2), vig);
  col *= 1.0 - focus * smoothstep(0.02, 0.4, r2) * 0.55;   // slow-motion "tunnel"
  col = aces(col);
  float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(vec3(l), col, sat);
  col = (col - 0.5) * contrast + 0.5;
  col *= mix(shadowTint, highTint, smoothstep(0.0, 0.75, l));
  col = mix(col, flashColor, flash);
  col = pow(max(col, 0.0), vec3(1.0 / 2.2));
  col += (hash(uv * res + fract(time) * 91.7) - 0.5) * grain;
  if (iris.z < 2.0) {
    float r = length((uv - iris.xy) * vec2(asp, 1.0));
    col *= smoothstep(iris.z + 0.004, iris.z - 0.004, r);
  }
  o = vec4(col, 1.0);
}`,Vu=`
precision highp float;
uniform sampler2D tScene; uniform sampler2D tDepth; uniform vec2 texel; uniform float near, far, focus, range, radius;
in vec2 vUv; out vec4 o;
float viewZ(float d){ float z = d * 2.0 - 1.0; return 2.0 * near * far / (far + near - z * (far - near)); }
float coc(vec2 uv){ float vz = viewZ(texture(tDepth, uv).r); float d = vz - focus; return clamp((abs(d) - range * 0.18) / (d < 0.0 ? range * 0.7 : range), 0.0, 1.0); }
const vec2 TAPS[12] = vec2[12](vec2(0.0, 0.29), vec2(0.4, -0.2), vec2(-0.5, -0.1), vec2(0.15, 0.68), vec2(-0.62, 0.4), vec2(0.72, 0.22),
  vec2(-0.22, -0.74), vec2(0.5, -0.68), vec2(-0.9, -0.3), vec2(0.92, -0.25), vec2(-0.4, 0.9), vec2(0.35, 0.93));
void main(){
  float c0 = coc(vUv);
  vec3 acc = texture(tScene, vUv).rgb; float w = 1.0;
  for (int i = 0; i < 12; i++) {
    vec2 uv = vUv + TAPS[i] * texel * radius * c0;
    float ci = coc(uv), wi = smoothstep(0.0, 0.35, ci) + 0.05;       // sharp things do not smear into the blur
    acc += min(texture(tScene, uv).rgb, vec3(8.0)) * wi; w += wi;
  }
  o = vec4(acc / w, c0);
}`,Hu=`
precision highp float;
uniform sampler2D tSrc; in vec2 vUv; out vec4 o;
void main(){ o = texture(tSrc, vUv); }`;function Uu(e,t){return new go({glslVersion:Qe,vertexShader:Iu,fragmentShader:e,uniforms:t,depthTest:!1,depthWrite:!1,toneMapped:!1})}var Wu=class{constructor(e){this.canvas=e;let t=this.renderer=new Fu({canvas:e,antialias:!1,alpha:!1,depth:!0,stencil:!1,powerPreference:`high-performance`,preserveDrawingBuffer:!1});t.setPixelRatio(1),t.outputColorSpace=Ge,t.toneMapping=0,t.shadowMap.enabled=!0,t.shadowMap.type=1,t.info.autoReset=!1,this.floatOK=t.capabilities.isWebGL2&&(t.extensions.has(`EXT_color_buffer_float`)||t.extensions.has(`EXT_color_buffer_half_float`)),this.maxSamples=t.capabilities.maxSamples||0;let n=new Tr;n.setAttribute(`position`,new ur(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3)),this.tri=new Yr(n,null),this.tri.frustumCulled=!1,this.fsScene=new jn,this.fsScene.add(this.tri),this.fsCam=new Xo,this.mPre=Uu(Lu,{tSrc:{value:null},texel:{value:new W},threshold:{value:1},knee:{value:.6}}),this.mDown=Uu(Ru,{tSrc:{value:null},texel:{value:new W}}),this.mUp=Uu(zu,{tSrc:{value:null},tAdd:{value:null},texel:{value:new W},spread:{value:1}}),this.mCopy=Uu(Hu,{tSrc:{value:null}}),this.mDof=Uu(Vu,{tScene:{value:null},tDepth:{value:null},texel:{value:new W},near:{value:.4},far:{value:420},focus:{value:8},range:{value:10},radius:{value:7}}),this.mFinal=Uu(Bu,{tScene:{value:null},tBloom:{value:null},tDof:{value:null},dof:{value:0},res:{value:new W(1,1)},time:{value:0},bloom:{value:.6},exposure:{value:1},vig:{value:.5},grain:{value:.03},sat:{value:1.08},contrast:{value:1.06},ca:{value:0},focus:{value:0},flash:{value:0},shadowTint:{value:new K(.96,1,1.06)},highTint:{value:new K(1.04,1,.95)},flashColor:{value:new K(1,1,1)},iris:{value:new G(.5,.5,9)}}),this.look={bloom:.36,exposure:.98,vig:.55,grain:.028,sat:1.1,contrast:1.07,ca:0,focus:0,flash:0,threshold:1.25,dof:0,dofFocus:8,dofRange:10},this.iris={x:.5,y:.5,r:9},this.levels=4,this.rtScene=null,this.rtDown=[],this.rtUp=[],this.cfg={samples:4,bloom:!0,shadow:2048},this.w=0,this.h=0,this.time=0,this.blank=new li(new Uint8Array([0,0,0,255]),1,1),this.blank.needsUpdate=!0}configure({samples:e,bloom:t}){let n=Math.min(e??this.cfg.samples,this.maxSamples),r=n!==this.cfg.samples||(t??this.cfg.bloom)!==this.cfg.bloom;this.cfg.samples=n,t!==void 0&&(this.cfg.bloom=t),r&&this.w&&this._alloc()}setSize(e,t){e=Math.max(2,Math.round(e)),t=Math.max(2,Math.round(t)),(e!==this.w||t!==this.h)&&(this.w=e,this.h=t,this.renderer.setSize(e,t,!1),this._alloc())}_alloc(){let{w:e,h:t}=this,n=this.floatOK?O:x,r=(e,t,r,i)=>{let a=new Wt(Math.max(2,e),Math.max(2,t),{type:n,format:N,depthBuffer:i,stencilBuffer:!1,samples:r,minFilter:v,magFilter:v,generateMipmaps:!1});return a.texture.colorSpace=Ke,a};if(this.rtScene?.dispose(),this.rtDown.forEach(e=>e.dispose()),this.rtUp.forEach(e=>e.dispose()),this.rtScene=r(e,t,this.cfg.samples,!0),this.rtScene.depthTexture?.dispose(),this.rtScene.depthTexture=new Ai(e,t),this.rtScene.depthTexture.type=E,this.rtDof?.dispose(),this.rtDof=r(e>>1,t>>1,0,!1),this.rtDown=[],this.rtUp=[],this.cfg.bloom){let n=e,i=t;for(let e=0;e<this.levels;e++)n=Math.max(2,n>>1),i=Math.max(2,i>>1),this.rtDown.push(r(n,i,0,!1)),e<this.levels-1&&this.rtUp.push(r(n,i,0,!1))}}selfTest(e,t){let n=this.renderer.getContext(),r=new Uint8Array(4),i=()=>{this.render(e,t,0);let i=0;for(let[e,t]of[[.5,.3],[.3,.2],[.7,.45],[.5,.6]])n.readPixels(this.w*e|0,this.h*t|0,1,1,n.RGBA,n.UNSIGNED_BYTE,r),i+=r[0]+r[1]+r[2];return i};return i()>60?`ok`:(this.cfg.samples=0,this._alloc(),i()>60?`no-msaa`:(this.floatOK=!1,this._alloc(),i()>60?`ldr`:`failed`))}_draw(e,t){this.tri.material=e,this.renderer.setRenderTarget(t),this.renderer.render(this.fsScene,this.fsCam)}render(e,t,n=0){let r=this.renderer;this.time+=n,r.info.reset(),r.setRenderTarget(this.rtScene),r.render(e,t),this.stats={calls:r.info.render.calls,tris:r.info.render.triangles};let i=this.blank;if(this.cfg.bloom&&this.rtDown.length){let e=this.look,t=this.rtDown,n=this.rtUp;this.mPre.uniforms.tSrc.value=this.rtScene.texture,this.mPre.uniforms.texel.value.set(.5/t[0].width,.5/t[0].height),this.mPre.uniforms.threshold.value=e.threshold,this._draw(this.mPre,t[0]);for(let e=1;e<t.length;e++)this.mDown.uniforms.tSrc.value=t[e-1].texture,this.mDown.uniforms.texel.value.set(1/t[e-1].width,1/t[e-1].height),this._draw(this.mDown,t[e]);let r=t[t.length-1];for(let e=t.length-2;e>=0;e--)this.mUp.uniforms.tSrc.value=r.texture,this.mUp.uniforms.tAdd.value=t[e].texture,this.mUp.uniforms.texel.value.set(1/r.width,1/r.height),this._draw(this.mUp,n[e]),r=n[e];i=r.texture}let a=this.mFinal.uniforms,o=this.look;if(o.dof>.01&&this.rtScene.depthTexture){let e=this.mDof.uniforms;e.tScene.value=this.rtScene.texture,e.tDepth.value=this.rtScene.depthTexture,e.texel.value.set(1/this.rtDof.width,1/this.rtDof.height),e.near.value=t.near,e.far.value=t.far,e.focus.value=o.dofFocus,e.range.value=o.dofRange,e.radius.value=Math.max(3,this.h/260),this._draw(this.mDof,this.rtDof),a.tDof.value=this.rtDof.texture,a.dof.value=Math.min(1,o.dof)}else a.tDof.value=this.blank,a.dof.value=0;a.tScene.value=this.rtScene.texture,a.tBloom.value=i,a.res.value.set(this.w,this.h),a.time.value=this.time,a.bloom.value=this.cfg.bloom?o.bloom:0,a.exposure.value=o.exposure,a.vig.value=o.vig,a.grain.value=o.grain,a.sat.value=o.sat,a.contrast.value=o.contrast,a.ca.value=o.ca,a.focus.value=o.focus,a.flash.value=o.flash,a.iris.value.set(this.iris.x,this.iris.y,this.iris.r),this._draw(this.mFinal,null)}},Gu=class{constructor(e,t){this.gfx=e;let n=Math.min(window.devicePixelRatio||1,3),r=matchMedia(`(pointer: coarse)`).matches,i=navigator.hardwareConcurrency||4,a=navigator.deviceMemory||4,o=`high`;r&&(o=i<=4||a<=3?`low`:i>=8&&a>=6?`high`:`med`),t&&(o=t),this.tier=o,this.dpr=n,this.forced=!!t;let s={high:{maxPR:Math.min(n,2),minPR:1,samples:4,bloom:!0,shadow:2048,particles:1},med:{maxPR:Math.min(n,1.6),minPR:.9,samples:4,bloom:!0,shadow:1536,particles:.8},low:{maxPR:Math.min(n,1.25),minPR:.75,samples:2,bloom:!0,shadow:1024,particles:.55}};this.s={...s[o]},this.pr=this.s.maxPR,this.acc=0,this.frames=0,this.slow=0,this.good=0,this.level=0,this.locked=!1,this.onChange=null,e.configure({samples:this.s.samples,bloom:this.s.bloom})}get shadowSize(){return this.s.shadow}get particleScale(){return this.s.particles}resize(){let e=window.innerWidth,t=window.innerHeight;this.gfx.setSize(e*this.pr,t*this.pr)}tick(e){if(this.locked||e>.25||(this.acc+=e,this.frames++,this.acc<.75))return;let t=this.acc/this.frames*1e3;this.acc=0,this.frames=0,this.lastAvg=t,t>21?(this.slow++,this.good=0,this.slow>=2&&(this.slow=0,this._down(t>30?.8:.9))):(this.slow=0,this.good++)}_down(e){if(this.pr>this.s.minPR+.01)this.pr=Math.max(this.s.minPR,this.pr*e);else if(this.s.samples>0)this.s.samples=this.s.samples>2?2:0,this.gfx.configure({samples:this.s.samples});else if(this.s.shadow>1024)this.s.shadow=1024,this.onChange?.(`shadow`);else if(this.s.minPR>.6)this.s.minPR=.6,this.pr=Math.max(.6,this.pr*e);else if(this.s.bloom)this.s.bloom=!1,this.gfx.configure({bloom:!1});else return;this.level++,this.resize()}},Ku=class{constructor(e){this.el=e,this.handlers=new Set,this.active=new Map,this.threshold=22,this.enabled=!0;let t={passive:!1};e.addEventListener(`pointerdown`,e=>this._down(e),t),e.addEventListener(`pointermove`,e=>this._move(e),t),e.addEventListener(`pointerup`,e=>this._up(e),t),e.addEventListener(`pointercancel`,e=>this.active.delete(e.pointerId),t);for(let n of[`touchstart`,`touchmove`,`touchend`,`gesturestart`,`contextmenu`,`dblclick`])e.addEventListener(n,e=>{e.target.closest?.(`[data-ui]`)||e.preventDefault()},t);window.addEventListener(`keydown`,e=>{let t={ArrowLeft:`left`,ArrowRight:`right`,ArrowUp:`up`,ArrowDown:`down`,a:`left`,d:`right`,w:`up`,s:`down`," ":`up`,Enter:`tap`}[e.key];t&&(e.repeat||this._emit(t),e.preventDefault())})}on(e){return this.handlers.add(e),()=>this.handlers.delete(e)}_emit(e,t){if(this.enabled)for(let n of this.handlers)n(e,t)}_down(e){if(!e.target.closest?.(`[data-ui]`)){this.active.set(e.pointerId,{x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,t:performance.now(),fired:!1});try{this.el.setPointerCapture(e.pointerId)}catch{}}}_move(e){let t=this.active.get(e.pointerId);if(!t)return;let n=e.clientX-t.x,r=e.clientY-t.y,i=Math.abs(n),a=Math.abs(r);if(Math.max(i,a)<(t.fired?this.threshold*2.2:this.threshold))return;let o=i>a?n>0?`right`:`left`:r>0?`down`:`up`;t.x=e.clientX,t.y=e.clientY,t.fired&&o===t.last||(t.fired=!0,t.last=o,this._emit(o,e))}_up(e){let t=this.active.get(e.pointerId);t&&(this.active.delete(e.pointerId),!t.fired&&Math.hypot(e.clientX-t.x0,e.clientY-t.y0)<12&&this._emit(`tap`,e))}},qu=Math.PI*2,J=(e,t=0,n=1)=>e<t?t:e>n?n:e,Y=(e,t,n)=>e+(t-e)*n,Ju=e=>(e=J(e),e*e*(3-2*e)),Yu=e=>(e=J(e),e*e*e*(e*(e*6-15)+10)),Xu=(e,t,n,r)=>e+(t-e)*(1-Math.exp(-n*r)),Zu=(e,t,n,r)=>e+(((t-e+Math.PI)%qu+qu)%qu-Math.PI)*(1-Math.exp(-n*r)),Qu={linear:e=>J(e),inQuad:e=>(e=J(e),e*e),outQuad:e=>(e=J(e),1-(1-e)*(1-e)),inOutQuad:e=>(e=J(e),e<.5?2*e*e:1-2*(1-e)*(1-e)),inCubic:e=>(e=J(e),e*e*e),outCubic:e=>{e=J(e);let t=1-e;return 1-t*t*t},inOutCubic:e=>(e=J(e),e<.5?4*e*e*e:1-(-2*e+2)**3/2),outQuart:e=>{e=J(e);let t=1-e;return 1-t*t*t*t},inQuart:e=>(e=J(e),e*e*e*e),outExpo:e=>(e=J(e),e>=1?1:1-2**(-10*e)),inExpo:e=>(e=J(e),e<=0?0:2**(10*e-10)),outBack:(e,t=1.70158)=>{e=J(e);let n=e-1;return 1+n*n*((t+1)*n+t)},inBack:(e,t=1.70158)=>(e=J(e),e*e*((t+1)*e-t)),outElastic:e=>(e=J(e),e===0||e===1?e:2**(-10*e)*Math.sin((e*10-.75)*(qu/3))+1),outBounce:e=>{e=J(e);let t=7.5625,n=2.75;return e<1/n?t*e*e:e<2/n?t*(e-=1.5/n)*e+.75:e<2.5/n?t*(e-=2.25/n)*e+.9375:t*(e-=2.625/n)*e+.984375}};function $u(e){let t=e>>>0,n=()=>{t=t+0x6d2b79f5|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296};return n.range=(e,t)=>e+(t-e)*n(),n.int=(e,t)=>Math.floor(e+(t-e+1)*n()),n.pick=e=>e[Math.floor(n()*e.length)],n.sign=()=>n()<.5?-1:1,n}var ed=e=>{let t=Math.sin(e*127.1+311.7)*43758.5453123;return t-Math.floor(t)};function td(e){let t=Math.floor(e),n=e-t,r=n*n*(3-2*n);return Y(ed(t),ed(t+1),r)*2-1}var nd=class{constructor(e=120,t=14,n=0){this.k=e,this.d=t,this.x=n,this.v=0,this.target=n}step(e){let t=Math.max(1,Math.ceil(e/.008)),n=e/t;for(;t--;)this.v+=(-(this.x-this.target)*this.k-this.v*this.d)*n,this.x+=this.v*n;return this.x}kick(e){this.v+=e}snap(e){this.x=e,this.target=e,this.v=0}};function rd(e,t){let n=document.createElement(`canvas`);return n.width=e,n.height=t,n}var id=4;function ad(e){id=Math.min(8,e||1)}function od(e,{srgb:t=!0,repeat:n=[1,1],wrap:r=!0}={}){let i=new ki(e);return i.wrapS=i.wrapT=r?f:p,i.repeat.set(n[0],n[1]),i.colorSpace=t?Ge:``,i.anisotropy=id,i.generateMipmaps=!0,i.minFilter=b,i}function sd(e){let t=$u(e),n=new Float32Array(4096);for(let e=0;e<n.length;e++)n[e]=t();return(e,t,r)=>{let i=Math.floor(e),a=Math.floor(t),o=e-i,s=t-a,c=o*o*(3-2*o),l=s*s*(3-2*s),u=(i%r+r)%r,d=(u+1)%r,f=(a%r+r)%r,p=(f+1)%r,m=n[f*64+u],h=n[f*64+d],g=n[p*64+u],_=n[p*64+d];return m+(h-m)*c+(g-m)*l+(m-h-g+_)*c*l}}function cd(e,t,n,r,i){let a=0,o=.5,s=r,c=0;for(let r=0;r<i;r++)a+=o*e(t*s,n*s,s),c+=o,o*=.5,s*=2;return a/c}function ld(e,t,n){let r=rd(e,t),i=rd(e,t),a=r.getContext(`2d`),o=i.getContext(`2d`),s=a.createImageData(e,t),c=o.createImageData(e,t),l=new Float32Array(e*t),u={r:0,g:0,b:0,rough:.5,h:0};for(let r=0;r<t;r++)for(let i=0;i<e;i++){n((i+.5)/e,(r+.5)/t,u);let a=(r*e+i)*4;s.data[a]=J(u.r)*255,s.data[a+1]=J(u.g)*255,s.data[a+2]=J(u.b)*255,s.data[a+3]=255;let o=J(u.rough)*255;c.data[a]=o,c.data[a+1]=o,c.data[a+2]=o,c.data[a+3]=255,l[r*e+i]=u.h}return a.putImageData(s,0,0),o.putImageData(c,0,0),{cA:r,cR:i,H:l,w:e,h:t}}function ud(e,t,n,r){let i=rd(t,n),a=i.getContext(`2d`),o=a.createImageData(t,n);for(let i=0;i<n;i++){let a=(i+n-1)%n,s=(i+1)%n;for(let n=0;n<t;n++){let c=(n+t-1)%t,l=(n+1)%t,u=(e[i*t+l]-e[i*t+c])*r,d=(e[s*t+n]-e[a*t+n])*r,f=1/Math.sqrt(u*u+d*d+1),p=(i*t+n)*4;o.data[p]=(-u*f*.5+.5)*255,o.data[p+1]=(d*f*.5+.5)*255,o.data[p+2]=(f*.5+.5)*255,o.data[p+3]=255}}return a.putImageData(o,0,0),i}function dd(e,{repeat:t=[1,1],normal:n=2.5}={}){return{map:od(e.cA,{repeat:t}),roughnessMap:od(e.cR,{srgb:!1,repeat:t}),normalMap:n?od(ud(e.H,e.w,e.h,n),{srgb:!1,repeat:t}):null}}var fd=e=>[(e>>16&255)/255,(e>>8&255)/255,(e&255)/255],pd=(e,t)=>{let n=Math.sin(e*127.1+t*311.7)*43758.5453;return n-Math.floor(n)};function md(){let e=sd(11),t=fd(9060138),n=fd(0xcdbb98),r=fd(3878181);return dd(ld(512,512,(i,a,o)=>{let s=Math.floor(i*4),c=Math.floor(a*4),l=i*4-s,u=a*4-c,d=Math.min(l,1-l,u,1-u),f=Ju((d-.018)/.035),p=(s+c)%2==0?t:n,m=.88+pd(s,c)*.2,h=cd(e,i,a,16,3),g=cd(e,i+.37,a+.11,4,3),_=m*(.9+.2*h-.14*Ju((g-.52)*5))*(.8+.2*Ju(d/.16));o.r=Y(r[0],p[0]*_,f),o.g=Y(r[1],p[1]*_,f),o.b=Y(r[2],p[2]*_,f),o.rough=Y(.95,J(.2+.3*g+.12*h,.12,.6),f),o.h=f*(.92+.08*h)}),{normal:3})}function hd(){let e=sd(23),t=fd(0xf0e8da),n=fd(0xa89d8c);return dd(ld(512,512,(r,i,a)=>{let o=Math.floor(i*8),s=r*4+o%2*.5,c=Math.floor(s),l=s-c,u=i*8-o,d=Math.min(l*2,(1-l)*2,u,1-u),f=Ju((d-.03)/.06),p=.92+pd(c%4,o)*.1,m=cd(e,r,i,4,4),h=p*(.93+.1*m);a.r=Y(n[0],t[0]*h,f),a.g=Y(n[1],t[1]*h,f),a.b=Y(n[2],t[2]*h*.99,f),a.rough=Y(.9,.12+.2*m,f),a.h=f*(.85+.15*Ju(d/.3))}),{normal:2.2})}function gd(){let e=sd(37);return dd(ld(256,256,(t,n,r)=>{let i=e(t*2,n*64,64)*.5+e(t*4+7,n*64+9,64)*.5,a=cd(e,t,n,2,4),o=e(t*16+3,n*16,16)**6,s=.92+.05*i+.04*(a-.5);r.r=s*.98,r.g=s*.99,r.b=+s,r.rough=J(.3+.16*i+.2*(a-.5)+.25*o,.18,.62),r.h=i*.6+o}),{normal:.5})}function _d(){let e=sd(51);return dd(ld(512,512,(t,n,r)=>{let i=cd(e,t,n,2,4),a=cd(e,t+.5,n+.2,4,4),o=t*3+i*2.2,s=n*3+a*2.2,c=Math.abs(Math.sin((o+s*.6)*Math.PI));c=(1-c)**9;let l=(1-Math.abs(Math.sin((o*.7-s*1.3+i*3)*Math.PI)))**14*.6,u=.92+.08*a-c*.4-l*.25;r.r=.95*u+c*.03,r.g=.93*u,r.b=.89*u-c*.03,r.rough=.12+.12*i,r.h=.5}),{normal:0})}function vd(){let e=sd(67);return dd(ld(256,512,(t,n,r)=>{let i=Math.floor(t*4),a=t*4-i,o=pd(i,7)*10,s=cd(e,t,n+o,2,3),c=e(t*32+s*6,(n+o)*4,4)*.6+e(t*64,(n+o)*8,8)*.4,l=Ju(Math.min(a,1-a)/.03),u=(.82+pd(i,3)*.3)*(.78+.34*c)*(.55+.45*l);r.r=.66*u,r.g=.43*u,r.b=.24*u,r.rough=.5+.3*c,r.h=l*(.7+.3*c)}),{normal:1.6})}function yd(){let e=sd(83);return dd(ld(256,256,(t,n,r)=>{let i=cd(e,t,n,2,5),a=cd(e,t+.3,n+.6,16,2),o=.86+.16*i+.05*a;r.r=o,r.g=o,r.b=o,r.rough=.8+.15*a,r.h=i*.6+a*.4}),{normal:.8})}function bd(e=0,t=1.6){let n=rd(128,128),r=n.getContext(`2d`),i=r.createImageData(128,128);for(let n=0;n<128;n++)for(let r=0;r<128;r++){let a=J(1-(Math.hypot(r-64+.5,n-64+.5)/64-e)/(1-e))**+t,o=(n*128+r)*4;i.data[o]=255,i.data[o+1]=255,i.data[o+2]=255,i.data[o+3]=a*255}r.putImageData(i,0,0);let a=new ki(n);return a.colorSpace=``,a}function xd(){let e=rd(512,256),t=e.getContext(`2d`),n=sd(5),r=(e,n)=>{let r=e%4*128,i=Math.floor(e/4)*128,a=t.createImageData(128,128);for(let e=0;e<128;e++)for(let t=0;t<128;t++){let r=(t+.5)/128*2-1,i=(e+.5)/128*2-1,o=J(n(r,i,Math.hypot(r,i),(t+.5)/128,(e+.5)/128)),s=(e*128+t)*4;a.data[s]=255,a.data[s+1]=255,a.data[s+2]=255,a.data[s+3]=o*255}t.putImageData(a,r,i)};r(0,(e,t,n)=>J(1-n)**1.8),r(1,(e,t,n)=>J(1-n)**6+(J(1-Math.abs(e)*9)**2*J(1-Math.abs(t))+J(1-Math.abs(t)*9)**2*J(1-Math.abs(e)))*.9),r(2,(e,t,r,i,a)=>J((.72+.2*n(i*6,a*6,6)-r)*9)),r(3,(e,t,n)=>J(1-Math.abs(n-.78)/.16)**2),r(4,(e,t)=>J(1-Math.abs(t)*5)**2*J(1-Math.abs(e))**.6),r(5,(e,t,n)=>J(((.55+.4*Math.abs(Math.cos(Math.atan2(t,e)*2.5))**6)*.95-n)*14)),r(6,(e,t,r,i,a)=>{let o=cd(n,i,a,4,4);return J(1-r)**1.3*J(o*2.2-.35)}),r(7,(e,t,n)=>J((.62-Math.hypot(e,+t+Math.max(0,-t)*.5))*8));let i=new ki(e);return i.colorSpace=``,i.generateMipmaps=!0,i.minFilter=b,i}var Sd=`
precision highp float;
uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
in vec3 position; in vec2 uv;
in vec3 iPos; in vec4 iSRT; in vec4 iCol;
out vec2 vUv; out vec4 vCol;
void main(){
  vec4 mv = viewMatrix * vec4(iPos, 1.0);
  float s = sin(iSRT.y), c = cos(iSRT.y);
  vec2 p = position.xy * vec2(1.0 + iSRT.w, 1.0);
  p = vec2(p.x * c - p.y * s, p.x * s + p.y * c) * iSRT.x;
  mv.xy += p;
  gl_Position = projectionMatrix * mv;
  float ti = iSRT.z;
  vec2 cell = vec2(mod(ti, 4.0), floor(ti / 4.0));
  vUv = vec2((cell.x + uv.x) * 0.25, 1.0 - (cell.y + 1.0 - uv.y) * 0.5);
  vCol = iCol;
}`,Cd=`
precision highp float;
uniform sampler2D tAtlas;
in vec2 vUv; in vec4 vCol; out vec4 o;
void main(){ float a = texture(tAtlas, vUv).a; o = vec4(vCol.rgb * a, vCol.a * a); }`,wd={PUFF:0,GLINT:1,CRUMB:2,RING:3,STREAK:4,STAR:5,SMOKE:6,DROP:7},Td=class{constructor(e=700){let t=this.N=e;this.count=0,this.scale=1;let n=e=>new Float32Array(t*e);this.p=n(3),this.v=n(3),this.life=n(1),this.max=n(1),this.size=n(2),this.rot=n(2),this.c0=n(3),this.c1=n(3),this.misc=n(8);let r=new os;r.setAttribute(`position`,new ur(new Float32Array([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0]),3)),r.setAttribute(`uv`,new ur(new Float32Array([0,0,1,0,1,1,0,1]),2)),r.setIndex([0,1,2,0,2,3]),this.aPos=new pi(new Float32Array(t*3),3).setUsage(Ze),this.aSRT=new pi(new Float32Array(t*4),4).setUsage(Ze),this.aCol=new pi(new Float32Array(t*4),4).setUsage(Ze),r.setAttribute(`iPos`,this.aPos),r.setAttribute(`iSRT`,this.aSRT),r.setAttribute(`iCol`,this.aCol),r.instanceCount=0;let i=new go({glslVersion:Qe,vertexShader:Sd,fragmentShader:Cd,uniforms:{tAtlas:{value:xd()}},transparent:!0,depthWrite:!1,depthTest:!0,blending:5,blendEquation:100,blendSrc:201,blendDst:205,blendSrcAlpha:201,blendDstAlpha:205});this.mesh=new Yr(r,i),this.mesh.frustumCulled=!1,this.mesh.renderOrder=50,this.geo=r}clear(){this.count=0,this.geo.instanceCount=0}emit(e){let t;t=this.count<this.N?this.count++:Math.random()*this.N|0;let n=t*3,r=t*2,i=t*8;this.p[n]=e.x,this.p[n+1]=e.y,this.p[n+2]=e.z,this.v[n]=e.vx||0,this.v[n+1]=e.vy||0,this.v[n+2]=e.vz||0,this.life[t]=0,this.max[t]=e.life||1;let a=e.size||[1,1];this.size[r]=a[0],this.size[r+1]=a[1],this.rot[r]=e.rot??Math.random()*6.283,this.rot[r+1]=e.spin||0;let o=e.color,s=e.color2||o;this.c0[n]=o[0],this.c0[n+1]=o[1],this.c0[n+2]=o[2],this.c1[n]=s[0],this.c1[n+1]=s[1],this.c1[n+2]=s[2],this.misc[i]=e.alpha??1,this.misc[i+1]=e.add||0,this.misc[i+2]=e.tex||0,this.misc[i+3]=e.grav||0,this.misc[i+4]=e.drag||0,this.misc[i+5]=e.fadeIn??.12,this.misc[i+6]=e.floor??-1e9,this.misc[i+7]=e.stretch||0}_kill(e){let t=--this.count;if(e===t)return;let n=(n,r)=>{for(let i=0;i<r;i++)n[e*r+i]=n[t*r+i]};n(this.p,3),n(this.v,3),n(this.life,1),n(this.max,1),n(this.size,2),n(this.rot,2),n(this.c0,3),n(this.c1,3),n(this.misc,8)}update(e){let t=this.aPos.array,n=this.aSRT.array,r=this.aCol.array;for(let i=0;i<this.count;i++){if(this.life[i]+=e,this.life[i]>=this.max[i]){this._kill(i),i--;continue}let a=i*3,o=i*2,s=i*8,c=i*4,l=Math.exp(-this.misc[s+4]*e);this.v[a]*=l,this.v[a+1]=this.v[a+1]*l-this.misc[s+3]*e,this.v[a+2]*=l,this.p[a]+=this.v[a]*e,this.p[a+1]+=this.v[a+1]*e,this.p[a+2]+=this.v[a+2]*e;let u=this.misc[s+6];this.p[a+1]<u&&(this.p[a+1]=u,this.v[a+1]*=-.4,this.v[a]*=.6,this.v[a+2]*=.6,this.rot[o+1]*=.5),this.rot[o]+=this.rot[o+1]*e;let d=this.life[i]/this.max[i],f=1-(1-d)*(1-d),p=this.misc[s]*Math.min(1,d/Math.max(1e-4,this.misc[s+5]))*(1-d*d);t[a]=this.p[a],t[a+1]=this.p[a+1],t[a+2]=this.p[a+2],n[c]=this.size[o]+(this.size[o+1]-this.size[o])*f,n[c+1]=this.rot[o],n[c+2]=this.misc[s+2],n[c+3]=this.misc[s+7],r[c]=(this.c0[a]+(this.c1[a]-this.c0[a])*d)*p,r[c+1]=(this.c0[a+1]+(this.c1[a+1]-this.c0[a+1])*d)*p,r[c+2]=(this.c0[a+2]+(this.c1[a+2]-this.c0[a+2])*d)*p,r[c+3]=p*(1-this.misc[s+1])}this.geo.instanceCount=this.count,this.aPos.needsUpdate=!0,this.aSRT.needsUpdate=!0,this.aCol.needsUpdate=!0}};function Ed(e){let t=new jn,n=(e,n,r,i,a)=>{let o=new Yr(new no(e,n),new Lr({color:new K().setRGB(r[0],r[1],r[2]),side:2,toneMapped:!1}));return o.position.set(i[0],i[1],i[2]),a&&o.rotation.set(a[0],a[1],a[2]),t.add(o),o},r=Math.PI/2;n(120,120,[.26,.12,.07],[0,-22,0],[-r,0,0]),n(120,120,[.1,.075,.06],[0,22,0],[r,0,0]),n(120,44,[.42,.36,.28],[0,0,-60]),n(120,44,[.4,.33,.25],[0,0,60],[0,Math.PI,0]),n(120,44,[.34,.3,.25],[-60,0,0],[0,r,0]),n(120,44,[.38,.3,.22],[60,0,0],[0,-r,0]);for(let e=-2;e<=2;e++)for(let t=-1;t<=1;t++)n(9,9,[9,6.4,3.6],[e*22,21.5,t*30],[r,0,0]);n(34,14,[2.6,4.2,6.2],[-59.5,7,-8],[0,r,0]),n(46,8,[5,3.4,1.9],[0,3,59.5],[0,Math.PI,0]),n(26,7,[6,2,.4],[30,-9,-59.5]),n(18,5,[5,1.7,.4],[-30,-9,-59.5]);let i=new Ks(e),a=i.fromScene(t,.03);return i.dispose(),t.traverse(e=>{e.isMesh&&(e.geometry.dispose(),e.material.dispose())}),a.texture}var Dd=new G,Od=new G,kd=new G,Ad=new G,jd=class{constructor(e,t=2048){this.scene=e,this.hemi=new Ho(0xffe2c4,4860444,.3),e.add(this.hemi);let n=this.key=new as(0xffdcae,1.85);this.dir=new G(-.42,1,.36).normalize(),n.castShadow=!0,n.shadow.mapSize.set(t,t),this.extent=58;let r=n.shadow.camera;r.left=-this.extent,r.right=this.extent,r.top=this.extent,r.bottom=-this.extent,r.near=10,r.far=260,r.updateProjectionMatrix(),n.shadow.bias=-4e-4,n.shadow.normalBias=.12,n.shadow.radius=2.2,e.add(n,n.target);let i=this.rim=new as(9422079,.8);e.add(i,i.target),this.points=[];for(let t=0;t<3;t++){let t=new ns(0xff9a45,0,90,1.8);t.userData={cur:null,fade:0},e.add(t),this.points.push(t)}this.practicals=[],this.time=0,this.rimDir=new G(.5,.55,-.7).normalize()}setShadowSize(e){this.key.shadow.mapSize.set(e,e),this.key.shadow.map?.dispose(),this.key.shadow.map=null}addPractical(e,t,n,r=0xff9a45,i=500,a=.25){this.practicals.push({x:e,y:t,z:n,color:new K(r),intensity:i,flicker:a,seed:Math.random()*100})}update(e,t){this.time+=t,Ad.copy(this.dir).negate(),Od.crossVectors(Dd.set(0,1,0),Ad).normalize(),kd.crossVectors(Ad,Od).normalize();let n=this.extent*2/this.key.shadow.mapSize.x,r=Math.round(e.dot(Od)/n)*n,i=Math.round(e.dot(kd)/n)*n,a=e.dot(Ad);Dd.set(0,0,0).addScaledVector(Od,r).addScaledVector(kd,i).addScaledVector(Ad,a),this.key.target.position.copy(Dd),this.key.position.copy(Dd).addScaledVector(this.dir,130),this.key.target.updateMatrixWorld(),this.rim.target.position.copy(e),this.rim.position.copy(e).addScaledVector(this.rimDir,60),this.rim.target.updateMatrixWorld();let o=this.practicals;if(o.length){for(let t of o)t.d=(t.x-e.x)**2+(t.y-e.y)**2*.3+(t.z-e.z)**2;let n=[...o].sort((e,t)=>e.d-t.d).slice(0,this.points.length);for(let e of this.points){let r=e.userData;if(r.cur&&!n.includes(r.cur)&&(r.fade-=t*3,r.fade<=0&&(r.cur=null,r.fade=0)),r.cur)n.includes(r.cur)&&(r.fade=Math.min(1,r.fade+t*3));else{let t=n.find(e=>!this.points.some(t=>t.userData.cur===e));t&&(r.cur=t,r.fade=0,e.position.set(t.x,t.y,t.z),e.color.copy(t.color))}if(r.cur){let t=1+r.cur.flicker*(Math.sin(this.time*17+r.cur.seed)*.5+Math.sin(this.time*31.7+r.cur.seed*2)*.3+Math.sin(this.time*7.3+r.cur.seed)*.2);e.intensity=r.cur.intensity*r.fade*t}else e.intensity=0}}}};function Md(e,t=!1){let n=e[0].index!==null,r=new Set(Object.keys(e[0].attributes)),i=new Set(Object.keys(e[0].morphAttributes)),a={},o={},s=e[0].morphTargetsRelative,c=new Tr;c.morphTargetsRelative=s;let l=0;for(let u=0;u<e.length;++u){let d=e[u],f=0,p=0;if(n!==(d.index!==null))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them.`),null;for(let e in d.attributes){if(!r.has(e))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have compatible attributes; make sure "`+e+`" attribute exists among all geometries, or in none of them.`),null;a[e]===void 0&&(a[e]=[]),a[e].push(d.attributes[e]),f++}if(f!==r.size)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. Make sure all geometries have the same number of attributes.`),null;if(s!==d.morphTargetsRelative)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. .morphTargetsRelative must be consistent throughout all geometries.`),null;for(let t in d.morphAttributes){if(!i.has(t))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`.  .morphAttributes must be consistent throughout all geometries.`),null;if(d.morphAttributes[t].length!==e[0].morphAttributes[t].length)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have the same number of morph targets for the "`+t+`" morph attribute.`),null;o[t]===void 0&&(o[t]=[]),o[t].push(d.morphAttributes[t]),p++}if(p!==i.size)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. Make sure all geometries have the same number of morph attributes.`),null;if(t){let e;if(n)e=d.index.count;else if(d.attributes.position!==void 0)e=d.attributes.position.count;else return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. The geometry must have either an index or a position attribute`),null;c.addGroup(l,e,u),l+=e}}if(n){let t=0,n=[];for(let r=0;r<e.length;++r){let i=e[r].index;for(let e=0;e<i.count;++e)n.push(i.getX(e)+t);t+=e[r].attributes.position.count}c.setIndex(n)}for(let e in a){let t=Nd(a[e]);if(!t)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the `+e+` attribute.`),null;c.setAttribute(e,t)}for(let e in o){let t=o[e][0].length;if(t!==0){c.morphAttributes=c.morphAttributes||{},c.morphAttributes[e]=[];for(let n=0;n<t;++n){let t=[];for(let r=0;r<o[e].length;++r)t.push(o[e][r][n]);let r=Nd(t);if(!r)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the `+e+` morphAttribute.`),null;c.morphAttributes[e].push(r)}}}return c}function Nd(e){let t,n,r,i=-1,a=0;for(let o=0;o<e.length;++o){let s=e[o];if(t===void 0&&(t=s.array.constructor),t!==s.array.constructor)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes.`),null;if(n===void 0&&(n=s.itemSize),n!==s.itemSize)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes.`),null;if(r===void 0&&(r=s.normalized),r!==s.normalized)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes.`),null;if(i===-1&&(i=s.gpuType),i!==s.gpuType)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes.`),null;a+=s.count*n}let o=new t(a),s=new ur(o,n,r),c=0;for(let t=0;t<e.length;++t){let r=e[t];if(r.isInterleavedBufferAttribute){let e=c/n;for(let t=0,i=r.count;t<i;t++)for(let i=0;i<n;i++){let n=r.getComponent(t,i);s.setComponent(t+e,i,n)}}else o.set(r.array,c);c+=r.count*n}return i!==void 0&&(s.gpuType=i),s}var Pd=new G;function Fd(e,t,n,r,i,a){let o=2*Math.PI*i/4,s=Math.max(a-2*i,0),c=Math.PI/4;Pd.copy(t),Pd[r]=0,Pd.normalize();let l=.5*o/(o+s),u=1-Pd.angleTo(e)/c;return Math.sign(Pd[n])===1?u*l:s/(o+s)+l+l*(1-u)}var Id=class e extends Ni{constructor(e=1,t=1,n=1,r=2,i=.1){let a=r*2+1;if(i=Math.min(e/2,t/2,n/2,i),super(1,1,1,a,a,a),this.type=`RoundedBoxGeometry`,this.parameters={width:e,height:t,depth:n,segments:r,radius:i},a===1)return;let o=this.toNonIndexed();this.index=null,this.attributes.position=o.attributes.position,this.attributes.normal=o.attributes.normal,this.attributes.uv=o.attributes.uv;let s=new G,c=new G,l=new G(e,t,n).divideScalar(2).subScalar(i),u=this.attributes.position.array,d=this.attributes.normal.array,f=this.attributes.uv.array,p=u.length/6,m=new G,h=.5/a;for(let r=0,a=0;r<u.length;r+=3,a+=2)switch(s.fromArray(u,r),c.copy(s),c.x-=Math.sign(c.x)*h,c.y-=Math.sign(c.y)*h,c.z-=Math.sign(c.z)*h,c.normalize(),u[r+0]=l.x*Math.sign(s.x)+c.x*i,u[r+1]=l.y*Math.sign(s.y)+c.y*i,u[r+2]=l.z*Math.sign(s.z)+c.z*i,d[r+0]=c.x,d[r+1]=c.y,d[r+2]=c.z,Math.floor(r/p)){case 0:m.set(1,0,0),f[a+0]=Fd(m,c,`z`,`y`,i,n),f[a+1]=1-Fd(m,c,`y`,`z`,i,t);break;case 1:m.set(-1,0,0),f[a+0]=1-Fd(m,c,`z`,`y`,i,n),f[a+1]=1-Fd(m,c,`y`,`z`,i,t);break;case 2:m.set(0,1,0),f[a+0]=1-Fd(m,c,`x`,`z`,i,e),f[a+1]=Fd(m,c,`z`,`x`,i,n);break;case 3:m.set(0,-1,0),f[a+0]=1-Fd(m,c,`x`,`z`,i,e),f[a+1]=1-Fd(m,c,`z`,`x`,i,n);break;case 4:m.set(0,0,1),f[a+0]=1-Fd(m,c,`x`,`y`,i,e),f[a+1]=1-Fd(m,c,`y`,`x`,i,t);break;case 5:m.set(0,0,-1),f[a+0]=Fd(m,c,`x`,`y`,i,e),f[a+1]=1-Fd(m,c,`y`,`x`,i,t)}}static fromJSON(t){return new e(t.width,t.height,t.depth,t.segments,t.radius)}},Ld={envDiffuse:{value:.3}};function Rd(e,t){e.uniforms.uEnvDiffuse=Ld.envDiffuse;let n=e.fragmentShader.replace(`#include <common>`,`#include <common>
uniform float uEnvDiffuse;`+(t?`
varying vec3 vPbr;`:``)).replace(`#include <lights_fragment_maps>`,`#include <lights_fragment_maps>
#if defined( RE_IndirectDiffuse )
iblIrradiance *= uEnvDiffuse;
#endif`);t&&(e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
attribute vec3 aPbr;
varying vec3 vPbr;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vPbr = aPbr;`),n=n.replace(`#include <roughnessmap_fragment>`,`#include <roughnessmap_fragment>
roughnessFactor *= vPbr.x;`).replace(`#include <metalnessmap_fragment>`,`#include <metalnessmap_fragment>
metalnessFactor *= vPbr.y;`).replace(`#include <emissivemap_fragment>`,`#include <emissivemap_fragment>
totalEmissiveRadiance += diffuseColor.rgb * vPbr.z;`)),e.fragmentShader=n}function zd(e){return e.onBeforeCompile=e=>Rd(e,!0),e.customProgramCacheKey=()=>`vpbr`+(e.isMeshPhysicalMaterial?`p`:`s`),e}function Bd(e){return e.onBeforeCompile=e=>Rd(e,!1),e.customProgramCacheKey=()=>`envd`,e}function Vd(e={}){return zd(new _o({vertexColors:!0,roughness:1,metalness:1,...e}))}var Hd=Vd(),Ud=Vd({side:2}),Wd=new Map,Gd=(e,t)=>{let n=Wd.get(e);return n||(n=t(),Wd.set(e,n)),n},X={box:(e=1,t=1,n=1)=>Gd(`b${e},${t},${n}`,()=>new Ni(e,t,n)),rbox:(e=1,t=1,n=1,r=.1,i=2)=>Gd(`rb${e},${t},${n},${r},${i}`,()=>new Id(e,t,n,i,Math.min(r,e/2,t/2,n/2))),sphere:(e=1,t=20,n=14)=>Gd(`s${e},${t},${n}`,()=>new ro(e,t,n)),hemi:(e=1,t=20,n=8)=>Gd(`h${e},${t},${n}`,()=>new ro(e,t,n,0,Math.PI*2,0,Math.PI/2)),cyl:(e=1,t=1,n=1,r=16,i=!1)=>Gd(`c${e},${t},${n},${r},${i}`,()=>new Ii(e,t,n,r,1,i)),cone:(e=1,t=1,n=16)=>Gd(`k${e},${t},${n}`,()=>new Li(e,t,n)),capsule:(e=.5,t=1,n=14,r=6)=>Gd(`p${e},${t},${n},${r}`,()=>new Pi(e,t,r,n)),torus:(e=1,t=.2,n=10,r=24,i=Math.PI*2)=>Gd(`t${e},${t},${n},${r},${i}`,()=>new io(e,t,n,r,i)),lathe:(e,t=18)=>new to(e.map(e=>new W(e[0],e[1])),t),plane:(e=1,t=1)=>Gd(`pl${e},${t}`,()=>new no(e,t)),tube:(e,t=.1,n=16,r=8,i=!1)=>new ao(new qi(e.map(e=>new G(e[0],e[1],e[2])),i),n,t,r,i)},Kd=new qt,qd=new Ct,Jd=new rn,Yd=new G,Xd=new G,Zd=new K,Qd=new K,$d=new K;function ef(e,t,n){return Yd.set(e?e[0]:0,e?e[1]:0,e?e[2]:0),t?Jd.set(t[0],t[1],t[2],`YXZ`):Jd.set(0,0,0),qd.setFromEuler(Jd),typeof n==`number`?Xd.set(n,n,n):n?Xd.set(n[0],n[1],n[2]):Xd.set(1,1,1),new qt().compose(Yd,qd,Xd)}var tf=class{constructor(){this.geos=[],this.stack=[new qt]}push(e,t,n){let r=this.stack[this.stack.length-1].clone().multiply(ef(e,t,n));return this.stack.push(r),this}pushMatrix(e){return this.stack.push(this.stack[this.stack.length-1].clone().multiply(e)),this}pop(){return this.stack.pop(),this}get top(){return this.stack[this.stack.length-1]}add(e,t={}){let n=e,r=new Tr,i=n.attributes.position.clone(),a=n.attributes.normal?n.attributes.normal.clone():null;if(r.setAttribute(`position`,i),a&&r.setAttribute(`normal`,a),n.index)r.setIndex(n.index.clone());else{let e=new(i.count>65535?Uint32Array:Uint16Array)(i.count);for(let t=0;t<e.length;t++)e[t]=t;r.setIndex(new ur(e,1))}a||r.computeVertexNormals();let o=i.count,s=new Float32Array(o*3),c=new Float32Array(o*3);Zd.set(t.color??0xffffff);let l=t.color2!==void 0;l&&Qd.set(t.color2);let u=0,d=1;(l||t.ao)&&(n.computeBoundingBox(),u=n.boundingBox.min.y,d=n.boundingBox.max.y,d-u<1e-5&&(d=u+1));let f=t.rough??.7,p=t.metal??0,m=t.emit??0,h=r.attributes.normal;for(let e=0;e<o;e++){$d.copy(Zd);let n=(i.getY(e)-u)/(d-u);l&&$d.lerp(Qd,n),t.ao&&$d.multiplyScalar(1-t.ao*(1-Math.sqrt(nf(n)))),t.paint&&t.paint(i.getX(e),i.getY(e),i.getZ(e),h.getX(e),h.getY(e),h.getZ(e),$d),s[e*3]=$d.r,s[e*3+1]=$d.g,s[e*3+2]=$d.b,c[e*3]=f,c[e*3+1]=p,c[e*3+2]=m}if(r.setAttribute(`color`,new ur(s,3)),r.setAttribute(`aPbr`,new ur(c,3)),Kd.copy(this.top),t.matrix&&Kd.multiply(t.matrix),(t.pos||t.rot||t.scale!==void 0)&&Kd.multiply(ef(t.pos,t.rot,t.scale)),r.applyMatrix4(Kd),Kd.determinant()<0){let e=r.index.array;for(let t=0;t<e.length;t+=3){let n=e[t];e[t]=e[t+2],e[t+2]=n}}return this.geos.push(r),this}get empty(){return this.geos.length===0}build(){if(!this.geos.length)return new Tr;let e=this.geos.length===1?this.geos[0]:Md(this.geos,!1);for(let t of this.geos)t!==e&&t.dispose();return this.geos=[],e.computeBoundingSphere(),e.computeBoundingBox(),e}mesh(e=Hd,{cast:t=!0,receive:n=!0,name:r}={}){let i=new Yr(this.build(),e);return i.castShadow=t,i.receiveShadow=n,r&&(i.name=r),i}},nf=e=>e<0?0:e>1?1:e,rf=class{constructor(e=.1,t=0){this.geos=[],this.uvScale=e,this.c=Math.cos(t),this.s=Math.sin(t)}add(e,t={}){let n=new Tr;if(n.setAttribute(`position`,e.attributes.position.clone()),n.setAttribute(`normal`,e.attributes.normal.clone()),e.index)n.setIndex(e.index.clone());else{let t=e.attributes.position.count,r=new Uint16Array(t);for(let e=0;e<t;e++)r[e]=e;n.setIndex(new ur(r,1))}let r=t.matrix?t.matrix.clone():ef(t.pos,t.rot,t.scale);n.applyMatrix4(r);let i=n.attributes.position,a=n.attributes.normal,o=new Float32Array(i.count*2),s=t.uvScale??this.uvScale;for(let e=0;e<i.count;e++){let n=Math.abs(a.getX(e)),r=Math.abs(a.getY(e)),c=Math.abs(a.getZ(e)),l,u;if(r>=n&&r>=c?(l=i.getX(e),u=i.getZ(e)):c>=n?(l=i.getX(e),u=i.getY(e)):(l=i.getZ(e),u=i.getY(e)),t.swapUV){let e=l;l=u,u=e}o[e*2]=(l*this.c-u*this.s)*s,o[e*2+1]=(l*this.s+u*this.c)*s}return n.setAttribute(`uv`,new ur(o,2)),this.geos.push(n),this}mesh(e,{cast:t=!0,receive:n=!0}={}){let r=this.geos.length===1?this.geos[0]:Md(this.geos,!1);r.computeBoundingSphere(),r.computeBoundingBox();let i=new Yr(r,e);return i.castShadow=t,i.receiveShadow=n,this.geos=[],i}},Z={room:{x0:-112,x1:88,z0:-80,z1:24,h:44},hot:{x0:-62,x1:72,z0:-80,z1:-68,top:13},A:{x0:-52,x1:62,z0:-51,z1:-34,top:13},B:{x0:-55,x1:50,z0:-16,z1:-3,top:13},pass:{x0:-100,x1:40,z0:14,z1:24,top:13},door:{x0:55,x1:69,h:30},corr:{x0:49,x1:75,z0:24,z1:138,h:36},aisleN:-59.5,tableZ:-42.5,aisleS:-25,aisleP:5.5,corrX:62,start:{x:-99,z:-59.5},chef:{x:67.2,z:-42.5},lane:1.75},af=t({C:()=>Q,baguette:()=>If,basilPot:()=>_f,bottle:()=>vf,bowl:()=>Of,can:()=>bf,cardboardBox:()=>wf,carrot:()=>hf,cheeseWedge:()=>zf,cheeseWheel:()=>Rf,crate:()=>Cf,cuttingBoard:()=>Ff,doughBall:()=>Uf,egg:()=>Vf,eggplant:()=>mf,flourPile:()=>Wf,fryingPan:()=>Df,garlic:()=>df,jar:()=>xf,knife:()=>Nf,ladle:()=>jf,leaf:()=>gf,lemon:()=>uf,loaf:()=>Lf,mesh:()=>Xf,mill:()=>yf,mopBucket:()=>Yf,onion:()=>ff,pastaDish:()=>Gf,pastaNest:()=>Hf,pepper:()=>pf,pizza:()=>Kf,plate:()=>kf,plateStack:()=>Af,pot:()=>Tf,rollingPin:()=>Pf,sack:()=>Sf,salami:()=>Bf,saucepan:()=>Ef,stool:()=>qf,tomato:()=>lf,trashBin:()=>Jf,whisk:()=>Mf}),Q={steel:0xd3d8dc,steelDark:8291980,copper:0xc7683a,brass:0xcaa24a,iron:2500138,alu:0xb9bdc1,tomato:0xd4271c,basil:4034094,leaf:6466875,lemon:0xf3cf2c,garlic:0xefe7d7,onion:0xbb7430,carrot:0xea7a1c,eggplant:4924500,pepperR:0xcb2020,pepperY:0xf1b41f,pepperG:4164139,olive:5003810,cheese:0xf7c331,rind:0xdb9b2a,bread:0xd6a565,crust:10249e3,dough:0xf2e4c4,flour:0xfbf7ee,pasta:0xf2d172,egg:0xf4e3c9,salami:9185826,fat:0xf1d9c9,sauce:0xb8200f,wood:0xa26a37,woodDark:6175261,woodLight:0xd2a56b,ceramic:0xf5f0e7,glassG:3494943,oil:0xcfa726,wine:3869719,paper:0xf6f0e1,rubber:1842207,redCloth:0xc8231f,white:0xf3f0ea,cream:0xe7d5b0,plasticR:0xc93a2c,plasticB:3108787,plasticY:0xe6b32c,plasticG:4165466,cardboard:0xb48a57},of=new Map,sf=(e,t,n=16)=>{let r=e+`:`+n,i=of.get(r);return i||(i=X.lathe(t,n),of.set(r,i)),i},cf=e=>{let t=Math.sin(e*91.17+13.7)*43758.5453;return t-Math.floor(t)};function lf(e,t,n,r,i=1,a=!1){let o=a?16:10,s=a?12:7;e.add(X.sphere(.5,o,s),{pos:[t,n+.42*i,r],scale:[i,.84*i,i],color:Q.tomato,color2:0xe2392a,rough:.22}),e.add(X.cyl(.03,.05,.16,5),{pos:[t,n+.86*i,r],scale:i,color:3959586,rough:.8}),e.add(X.cone(.2,.06,5),{pos:[t,n+.8*i,r],scale:i,color:3963429,rough:.8})}function uf(e,t,n,r,i=1,a=0){e.add(X.sphere(.42,10,8),{pos:[t,n+.4*i,r],rot:[0,a,0],scale:[1.35*i,.95*i,.95*i],color:Q.lemon,rough:.45})}function df(e,t,n,r,i=1){e.add(X.sphere(.36,9,7),{pos:[t,n+.3*i,r],scale:[i,.85*i,i],color:Q.garlic,rough:.7,ao:.2}),e.add(X.cone(.1,.34,6),{pos:[t,n+.68*i,r],scale:i,color:0xd9cdb5,rough:.8})}function ff(e,t,n,r,i=1){e.add(X.sphere(.5,10,8),{pos:[t,n+.46*i,r],scale:[i,.92*i,i],color:Q.onion,color2:0xd69a4c,rough:.35}),e.add(X.cone(.1,.3,6),{pos:[t,n+1*i,r],scale:i,color:0xa88a52,rough:.8})}function pf(e,t,n,r,i=1,a=Q.pepperR,o=0){e.add(X.sphere(.5,10,8),{pos:[t,n+.6*i,r],rot:[0,o,0],scale:[.95*i,1.25*i,.95*i],color:a,rough:.18}),e.add(X.cyl(.06,.08,.35,5),{pos:[t,n+1.3*i,r],rot:[.3,o,0],scale:i,color:3502111,rough:.7})}function mf(e,t,n,r,i=1,a=0){e.push([t,n+.5*i,r],[0,a,Math.PI/2-.1],i),e.add(X.capsule(.48,1.4,10,5),{color:Q.eggplant,rough:.16}),e.add(X.cone(.42,.5,7),{pos:[0,1.2,0],color:4160038,rough:.7}),e.pop()}function hf(e,t,n,r,i=1,a=0){e.push([t,n+.22*i,r],[0,a,Math.PI/2],i),e.add(X.cone(.22,2.2,8),{color:Q.carrot,rough:.6}),e.add(X.cone(.2,.9,5),{pos:[0,-1.4,0],rot:[Math.PI,0,0],color:5216812,rough:.8}),e.pop()}function gf(e,t,n,r,i=1,a=0,o=.4,s=Q.basil){e.add(X.sphere(.5,7,5),{pos:[t,n,r],rot:[o,a,0],scale:[.55*i,.07*i,+i],color:s,color2:Q.leaf,rough:.55})}function _f(e,t,n,r,i=1,a=1){e.push([t,n,r],null,i),e.add(sf(`tpot`,[[0,0],[.62,0],[.86,1.2],[.92,1.2],[.92,1.34],[.8,1.34],[.78,1.25],[0,1.2]],12),{color:0xb5562f,rough:.8,ao:.25});for(let t=0;t<12;t++){let n=t*2.4+a,r=.25+cf(t+a)*.6,i=1.4+cf(t*3+a)*1.3;gf(e,Math.cos(n)*r,i,Math.sin(n)*r,.75+cf(t*7)*.5,n,.3+cf(t)*.8,t%3?Q.basil:Q.leaf)}e.pop()}function vf(e,t,n,r,{h:i=4,r:a=.5,color:o=Q.glassG,cap:s=9051160,labelColor:c=Q.paper,s:l=1}={}){let u=`btl${i},${a}`;e.push([t,n,r],null,l),e.add(sf(u,[[0,0],[a,0],[a,i*.56],[a*.9,i*.66],[a*.34,i*.8],[a*.3,i*.98],[a*.36,i],[0,i]],12),{color:o,rough:.08,metal:0}),e.add(X.cyl(a*1.02,a*1.02,i*.26,12,!0),{pos:[0,i*.3,0],color:c,rough:.75}),e.add(X.cyl(a*.34,a*.34,i*.07,8),{pos:[0,+i,0],color:s,rough:.4,metal:.4}),e.pop()}function yf(e,t,n,r,i=1,a=Q.woodDark){e.push([t,n,r],null,i),e.add(sf(`mill`,[[0,0],[.42,0],[.42,.3],[.28,.9],[.36,1.5],[.3,2],[.4,2.3],[.34,2.7],[.16,2.9],[.2,3.1],[0,3.15]],10),{color:a,rough:.3}),e.pop()}function bf(e,t,n,r,{r:i=.75,h:a=1.7,color:o=Q.plasticR,s=1}={}){e.add(X.cyl(i,i,a,12),{pos:[t,n+a*s/2,r],scale:s,color:Q.alu,rough:.3,metal:1}),e.add(X.cyl(i*1.01,i*1.01,a*.72,12,!0),{pos:[t,n+a*s/2,r],scale:s,color:o,rough:.6})}function xf(e,t,n,r,{r:i=.7,h:a=1.9,content:o=Q.sauce,s=1}={}){e.add(X.cyl(i,i,a,12),{pos:[t,n+a*s/2,r],scale:s,color:o,rough:.1}),e.add(X.cyl(i*.94,i*.94,a*.2,12),{pos:[t,n+a*s*1.06,r],scale:s,color:Q.brass,rough:.35,metal:1})}function Sf(e,t,n,r,{ry:i=0,s:a=1,color:o=0xd9c7a0}={}){e.push([t,n,r],[0,i,0],a),e.add(X.sphere(1,12,9),{pos:[0,2.3,0],scale:[2.3,2.5,1.5],color:o,rough:.9,ao:.35}),e.add(X.sphere(1,8,6),{pos:[0,4.9,0],scale:[1.5,.5,1],color:0xcdb98d,rough:.9}),e.add(X.torus(.75,.12,5,10),{pos:[0,4.55,0],rot:[Math.PI/2,0,0],color:9136957,rough:.9}),e.pop()}function Cf(e,t,n,r,{w:i=6,h:a=4,d:o=8,ry:s=0,color:c=Q.wood,slats:l=!0,open:u=!0}={}){e.push([t,n,r],[0,s,0]);let d=.28,f=8212262;e.add(X.box(i,d,o),{pos:[0,d/2,0],color:f,rough:.8});let p=l?Math.max(2,Math.round(a/1.4)):1,m=l?a/p*.78:a;for(let t=0;t<p;t++){let n=l?(t+.5)*(a/p):a/2,r=t%2?c:0xb07a44;e.add(X.box(i,m,d),{pos:[0,n,o/2-d/2],color:r,rough:.75}),e.add(X.box(i,m,d),{pos:[0,n,-o/2+d/2],color:r,rough:.75}),e.add(X.box(d,m,o-2*d),{pos:[i/2-d/2,n,0],color:r,rough:.75}),e.add(X.box(d,m,o-2*d),{pos:[-i/2+d/2,n,0],color:r,rough:.75})}for(let t of[-1,1])for(let n of[-1,1])e.add(X.box(.5,a,.5),{pos:[t*(i/2-.25),a/2,n*(o/2-.25)],color:f,rough:.8});u||e.add(X.box(i,d,o),{pos:[0,a-d/2,0],color:c,rough:.75}),e.pop()}function wf(e,t,n,r,{w:i=5,h:a=4,d:o=5,ry:s=0}={}){e.push([t,n,r],[0,s,0]),e.add(X.rbox(i,a,o,.12,1),{pos:[0,a/2,0],color:Q.cardboard,rough:.9,ao:.2}),e.add(X.box(i*1.005,.06,.5),{pos:[0,a,0],color:0xd9c9a4,rough:.6}),e.pop()}function Tf(e,t,n,r,{r:i=2.2,h:a=3,color:o=Q.steel,metal:s=1,rough:c=.28,lid:l=!1,s:u=1,inside:d=null,seg:f=18}={}){e.push([t,n,r],null,u);let p=`pot${i},${a}`;e.add(sf(p,[[0,0],[i*.97,0],[i,.12],[i,a],[i*1.05,a+.06],[i*1.05,a+.16],[i*.93,a+.16],[i*.93,.3],[0,.3]],f),{color:o,rough:c,metal:s});for(let t of[-1,1])e.add(X.torus(.5,.11,6,10,Math.PI),{pos:[t*(i+.08),a*.78,0],rot:[Math.PI/2,0,t>0?-Math.PI/2:Math.PI/2],color:Q.steel,rough:.3,metal:1});d!==null&&e.add(X.cyl(i*.93,i*.93,.05,f),{pos:[0,a*.82,0],color:d,rough:.25}),l&&(e.add(sf(`lid${i}`,[[0,.45],[i*.5,.36],[i*1.02,.08],[i*1.05,0],[0,0]],f),{pos:[0,a+.16,0],color:o,rough:c,metal:s}),e.add(X.sphere(.28,8,6),{pos:[0,a+.8,0],color:Q.iron,rough:.5})),e.pop()}function Ef(e,t,n,r,{r:i=1.4,h:a=1.5,color:o=Q.steel,ry:s=0,s:c=1,inside:l=null}={}){e.push([t,n,r],[0,s,0],c),e.add(sf(`sp${i},${a}`,[[0,0],[i*.96,0],[i,.1],[i,a],[i*1.05,a+.1],[i*.93,a+.1],[i*.93,.24],[0,.24]],14),{color:o,rough:.25,metal:1}),e.add(X.capsule(.16,2.4,8,3),{pos:[i+1.3,a*.82,0],rot:[0,0,Math.PI/2-.12],color:Q.iron,rough:.5}),l!==null&&e.add(X.cyl(i*.93,i*.93,.05,14),{pos:[0,a*.75,0],color:l,rough:.3}),e.pop()}function Df(e,t,n,r,{r:i=1.9,ry:a=0,color:o=Q.iron,metal:s=.6,rough:c=.42,s:l=1,tilt:u=0,food:d=null}={}){e.push([t,n,r],[u,a,0],l),e.add(sf(`fp${i}`,[[0,0],[i*.8,0],[i,.5],[i*1.04,.58],[i*.98,.6],[i*.78,.14],[0,.14]],18),{color:o,rough:c,metal:s}),e.add(X.capsule(.17,2.6,8,3),{pos:[i+1.45,.62,0],rot:[0,0,Math.PI/2-.1],color:1776414,rough:.55}),e.add(X.cyl(.22,.22,.5,8),{pos:[i+.2,.5,0],rot:[0,0,Math.PI/2],color:Q.steel,rough:.3,metal:1}),d!==null&&e.add(X.cyl(i*.76,i*.76,.1,14),{pos:[0,.2,0],color:d,rough:.5}),e.pop()}function Of(e,t,n,r,{r:i=2.1,h:a=1.6,color:o=Q.steel,metal:s=1,rough:c=.2,s:l=1,seg:u=18}={}){e.push([t,n,r],null,l),e.add(sf(`bowl${i},${a}`,[[0,0],[i*.42,0],[i*.74,a*.34],[i*.95,a*.78],[i,a],[i*.95,a],[i*.9,a*.8],[i*.68,a*.4],[i*.36,.14],[0,.14]],u),{color:o,rough:c,metal:s}),e.pop()}function kf(e,t,n,r,{r:i=1.9,color:a=Q.ceramic,s:o=1,rim:s=null}={}){e.push([t,n,r],null,o),e.add(sf(`plate${i}`,[[0,0],[i*.55,0],[i*.62,.08],[i,.24],[i,.3],[i*.6,.16],[0,.14]],18),{color:a,rough:.15}),s!==null&&e.add(X.torus(i*.9,.035,4,20),{pos:[0,.29,0],rot:[Math.PI/2,0,0],color:s,rough:.3}),e.pop()}function Af(e,t,n,r,i=6,a=1.9,o=Q.ceramic){for(let s=0;s<i;s++)kf(e,t+(cf(s+t)-.5)*.06,n+s*.17,r+(cf(s*3+r)-.5)*.06,{r:a,color:o})}function jf(e,t,n,r,{ry:i=0,rz:a=0,s:o=1,color:s=Q.steel}={}){e.push([t,n,r],[0,i,a],o),e.add(X.capsule(.09,3.6,6,2),{pos:[0,-1.8,0],color:s,rough:.25,metal:1}),e.add(X.hemi(.6,10,5),{pos:[0,-3.9,.3],rot:[Math.PI-.5,0,0],color:s,rough:.25,metal:1}),e.add(X.torus(.16,.05,4,8),{pos:[0,.1,0],color:s,rough:.3,metal:1}),e.pop()}function Mf(e,t,n,r,{ry:i=0,rz:a=0,s:o=1}={}){e.push([t,n,r],[0,i,a],o),e.add(X.capsule(.14,1.6,6,2),{pos:[0,-.8,0],color:Q.steel,rough:.3,metal:1});for(let t=0;t<4;t++)e.add(X.torus(.42,.03,4,12),{pos:[0,-2.4,0],rot:[0,t*Math.PI/4,0],scale:[1,1.9,1],color:Q.steel,rough:.3,metal:1});e.pop()}function Nf(e,{len:t=3.1,handle:n=1.5,cleaver:r=!1}={}){let i=r?1.5:.62,a=new ma;r?(a.moveTo(0,.2),a.lineTo(t,.2),a.lineTo(t,-i+.2),a.lineTo(.1,-i+.2),a.lineTo(0,.2)):(a.moveTo(0,.14),a.lineTo(t*.7,.12),a.quadraticCurveTo(t*.95,.02,t,-.3),a.quadraticCurveTo(t*.6,-i+.1,0,-i+.14),a.lineTo(0,.14));let o=new Qa(a,{depth:.07,bevelEnabled:!0,bevelThickness:.015,bevelSize:.03,bevelSegments:1,steps:1,curveSegments:6});o.translate(0,0,-.035),e.add(o,{color:0xe6ebee,rough:.14,metal:1}),e.add(X.rbox(n,.42,.3,.1,2),{pos:[-n/2-.05,-.05,0],color:r?Q.woodDark:1908e3,rough:.5}),e.add(X.box(.14,.5,.34),{pos:[-.02,-.06,0],color:Q.steel,rough:.3,metal:1});for(let t of[-n*.3,-n*.72])e.add(X.cyl(.05,.05,.32,6),{pos:[t,-.05,0],rot:[Math.PI/2,0,0],color:Q.brass,rough:.3,metal:1})}function Pf(e,{len:t=4.6,r:n=.42}={}){e.add(X.cyl(n,n,t,14),{rot:[0,0,Math.PI/2],color:Q.woodLight,rough:.55});for(let r of[-1,1])e.add(X.capsule(.17,.75,8,3),{pos:[r*(t/2+.55),0,0],rot:[0,0,Math.PI/2],color:Q.wood,rough:.5}),e.add(X.cyl(n*.92,n,.12,14),{pos:[r*(t/2+.04),0,0],rot:[0,0,Math.PI/2],color:0xc59a5e,rough:.6})}function Ff(e,t,n,r,{w:i=5,d:a=3.4,ry:o=0,color:s=Q.woodLight}={}){e.push([t,n,r],[0,o,0]),e.add(X.rbox(i,.32,a,.12,2),{pos:[0,.16,0],color:s,color2:0xdcb47c,rough:.6}),e.pop()}function If(e,t,n,r,{len:i=6,ry:a=0,s:o=1}={}){e.push([t,n+.5*o,r],[0,a,0],o),e.add(X.capsule(.5,i-1,14,5),{rot:[0,0,Math.PI/2],scale:[1,.92,.85],color:Q.bread,rough:.8,paint:(e,t,n,r,i,a,o)=>{i>.5&&Math.sin(t*5.2+e*3.5)>.6?o.setRGB(.93,.83,.62):i<-.1?o.multiplyScalar(.72):i>.8&&o.multiplyScalar(.9)}});for(let t=0;t<5;t++)e.add(X.capsule(.07,.75,6,2),{pos:[(t-2)*(i-2)/5,.44,0],rot:[Math.PI/2,.7,0],color:0xf2e2bc,rough:.85});e.pop()}function Lf(e,t,n,r,{ry:i=0,s:a=1}={}){e.add(X.sphere(1,12,9),{pos:[t,n+.8*a,r],rot:[0,i,0],scale:[1.7*a,.95*a,1.1*a],color:Q.crust,color2:Q.bread,rough:.75,ao:.2})}function Rf(e,t,n,r,{r:i=2.2,h:a=1.3,s:o=1,cut:s=!1}={}){let c=new Ii(i,i,a,20,1,!1,0,s?Math.PI*1.62:Math.PI*2);e.add(c,{pos:[t,n+a*o/2,r],scale:o,color:Q.rind,rough:.6}),s&&e.add(X.cyl(i*.985,i*.985,a*.98,20),{pos:[t,n+a*o/2,r],scale:[o*.999,o,o*.999],color:Q.cheese,rough:.5})}function zf(e,{len:t=1.5,w:n=1.2,h:r=.85,holes:i=!0}={}){let a=new ma;a.moveTo(-n/2,-t/2),a.lineTo(n/2,-t/2),a.lineTo(.04,t/2),a.lineTo(-.04,t/2),a.lineTo(-n/2,-t/2);let o=new Qa(a,{depth:r,bevelEnabled:!0,bevelThickness:.05,bevelSize:.05,bevelSegments:2,steps:1});if(o.rotateX(-Math.PI/2),e.add(o,{color:Q.cheese,color2:0xffd75a,rough:.42,paint:(e,n,r,i,a,o,s)=>{r>t/2-.12&&Math.abs(o)>.5&&s.setRGB(.72,.42,.05)}}),i){for(let[i,a,o,s]of[[-.25,.55,-.1,.16],[.2,.3,-.35,.13],[.05,.62,.25,.11],[-.1,.25,.3,.09],[.3,.6,-.5,.1]]){let c=i>0?1:-1,l=-o,u=n/2*(1-(l+t/2)/t);e.add(X.sphere(s,8,6),{pos:[c*+u,a*r/.85,l],scale:[.45,1,1],color:0xc98a12,rough:.6})}e.add(X.sphere(.13,8,6),{pos:[.1,r+.04,-.25],scale:[1,.3,1],color:0xc98a12,rough:.6}),e.add(X.sphere(.09,8,6),{pos:[-.18,r+.04,-.4],scale:[1,.3,1],color:0xc98a12,rough:.6})}}function Bf(e,t,n,r,{len:i=4,ry:a=0,s:o=1}={}){e.push([t,n+.5*o,r],[0,a,0],o),e.add(X.capsule(.5,i-1,10,4),{rot:[0,0,Math.PI/2],color:Q.salami,rough:.5,paint:(e,t,n,r,i,a,o)=>{Math.sin(t*17+n*13)*Math.sin(e*11)>.55&&o.setRGB(.86,.72,.66)}}),e.pop()}function Vf(e,t,n,r,i=1,a=Q.egg){e.add(X.sphere(.3,8,7),{pos:[t,n+.36*i,r],scale:[i,1.25*i,i],color:a,rough:.5})}function Hf(e,t,n,r,i=1){for(let a=0;a<4;a++)e.add(X.torus(.55-a*.1,.1,5,12),{pos:[t,n+.12*i+a*.12*i,r],rot:[Math.PI/2,0,a],scale:i,color:Q.pasta,rough:.6})}function Uf(e,t,n,r,i=1){e.add(X.sphere(.9,12,9),{pos:[t,n+.6*i,r],scale:[i,.72*i,i],color:Q.dough,rough:.75,ao:.15})}function Wf(e,t,n,r,i=1){e.add(X.sphere(1,10,6),{pos:[t,n,r],scale:[1.3*i,.32*i,1.1*i],color:Q.flour,rough:.95})}function Gf(e,t,n,r,i=1,a=0){kf(e,t,n,r,{s:i});for(let o=0;o<5;o++)e.add(X.torus(.62-o*.07,.13,5,12),{pos:[t+(cf(o+a)-.5)*.3*i,n+(.3+o*.13)*i,r+(cf(o*5+a)-.5)*.3*i],rot:[Math.PI/2+(cf(o)-.5)*.5,0,o*1.3],scale:i,color:Q.pasta,rough:.5});e.add(X.sphere(.5,8,6),{pos:[t,n+.92*i,r],scale:[i,.35*i,i],color:Q.sauce,rough:.3}),gf(e,t+.1*i,n+1.08*i,r,.5*i,a,.2)}function Kf(e,t,n,r,i=1,a=0){e.add(X.cyl(2.1,2.1,.16,20),{pos:[t,n+.08*i,r],scale:i,color:Q.woodLight,rough:.6}),e.add(X.torus(1.75,.2,6,20),{pos:[t,n+.28*i,r],rot:[Math.PI/2,0,0],scale:i,color:Q.bread,rough:.7}),e.add(X.cyl(1.75,1.75,.14,20),{pos:[t,n+.24*i,r],scale:i,color:0xc92f17,rough:.45});for(let o=0;o<7;o++){let s=o*.9+a,c=.4+cf(o+a)*1;e.add(X.sphere(.34,7,5),{pos:[t+Math.cos(s)*c*i,n+.33*i,r+Math.sin(s)*c*i],scale:[i,.25*i,i],color:0xf6efdc,rough:.35})}for(let o=0;o<4;o++)gf(e,t+Math.cos(o*1.7+a)*.9*i,n+.4*i,r+Math.sin(o*1.7+a)*.9*i,.5*i,o*2.1,.1)}function qf(e,t,n,r,{h:i=8,r:a=2.2,ry:o=0,color:s=Q.woodDark}={}){e.push([t,n,r],[0,o,0]),e.add(X.cyl(a,a*.96,.5,18),{pos:[0,i-.25,0],color:Q.wood,color2:0xb9814a,rough:.5});for(let t=0;t<4;t++){let n=t*Math.PI/2+Math.PI/4,r=Math.cos(n),o=Math.sin(n);e.add(X.cyl(.2,.24,i-.4,8),{pos:[r*a*.82,(i-.5)/2,o*a*.82],rot:[o*.1,0,-r*.1],color:s,rough:.5})}e.add(X.torus(a*.78,.1,5,16),{pos:[0,i*.35,0],rot:[Math.PI/2,0,0],color:Q.steelDark,rough:.35,metal:1}),e.pop()}function Jf(e,t,n,r,{r:i=3,h:a=9,color:o=5068128}={}){e.add(sf(`bin${i},${a}`,[[0,0],[i*.82,0],[i,a],[i*1.06,a],[i*1.06,a+.3],[i*.94,a+.3],[i*.78,.3],[0,.3]],16),{pos:[t,n,r],color:o,rough:.5,ao:.3})}function Yf(e,t,n,r,i=0){e.push([t,n,r],[0,i,0]),e.add(sf(`bucket`,[[0,0],[1.9,0],[2.4,4.2],[2.55,4.2],[2.55,4.5],[2.3,4.5],[1.8,.3],[0,.3]],14),{color:Q.plasticY,rough:.45,ao:.25}),e.add(X.cyl(.16,.16,16,8),{pos:[.6,8.5,.4],rot:[.12,0,-.1],color:Q.woodLight,rough:.6}),e.add(X.sphere(1,10,7),{pos:[.2,3.6,.2],scale:[1.6,.9,1.6],color:0xb9b5aa,rough:.95}),e.pop()}function Xf(e,...t){let n=new tf;return e(n,...t),n.mesh(Hd)}var{C:$}=af,Zf=Math.PI,Qf=Zf/2;function $f(){let e=new Sn;e.name=`kitchen`;let t={flames:[],shafts:[],steam:[],practicals:[]},n=$u(20240),r=Z.room,i=(e,t={})=>Bd(new _o({...e,roughness:1,metalness:0,...t})),a=i(md(),{envMapIntensity:.85,normalScale:new W(.8,.8)}),o=i(hd(),{envMapIntensity:.9,normalScale:new W(.7,.7)}),s=yd(),c=i(s,{color:0xdcc59a,envMapIntensity:.3}),l=i(s,{color:4864043,envMapIntensity:.15}),u=i(gd(),{metalness:1,color:0x9aa1a8,envMapIntensity:1,normalScale:new W(.3,.3)}),d=i(_d(),{envMapIntensity:1}),f=i(vd(),{envMapIntensity:.5}),p={mFloor:a,mTile:o,mPlaster:c,mSteel:u,mMarble:d,mWood:f},m=new rf(.1,Zf/4),h=new rf(1/11.2),g=new rf(1/30),_=new rf(1/30),v=new rf(1/9),y=new rf(.025),b=new rf(1/8),x=(e,t,n,r,i,a)=>e.add(X.plane(1,1),{pos:[(t+n)/2,(r+i)/2,a],scale:[n-t,i-r,1]}),S=(e,t,n,r,i,a)=>e.add(X.plane(1,1),{pos:[(t+n)/2,(r+i)/2,a],rot:[0,Zf,0],scale:[n-t,i-r,1]}),C=(e,t,n,r,i,a)=>e.add(X.plane(1,1),{pos:[a,(r+i)/2,(t+n)/2],rot:[0,Qf,0],scale:[n-t,i-r,1]}),w=(e,t,n,r,i,a)=>e.add(X.plane(1,1),{pos:[a,(r+i)/2,(t+n)/2],rot:[0,-Qf,0],scale:[n-t,i-r,1]}),T=(e,t,n,r,i,a,o,s={})=>e.add(X.box(1,1,1),{pos:[(t+n)/2,(r+i)/2,(a+o)/2],scale:[n-t,i-r,o-a],...s}),E=(e,t,n,r,i,a=0)=>e.add(X.plane(1,1),{pos:[(t+n)/2,a,(r+i)/2],rot:[-Qf,0,0],scale:[n-t,i-r,1]});E(m,r.x0,r.x1,r.z0,r.z1),E(m,Z.corr.x0,Z.corr.x1,Z.corr.z0,Z.corr.z1+60),E(m,Z.pass.x0-12,Z.pass.x1+6,r.z1,r.z1+34),x(h,r.x0,r.x1,0,30,r.z0),x(g,r.x0,r.x1,30,r.h,r.z0),C(h,r.z0,r.z1,0,30,r.x0),C(g,r.z0,r.z1,30,r.h,r.x0),w(h,r.z0,r.z1,0,30,r.x1),w(g,r.z0,r.z1,30,r.h,r.x1);let D=Z.pass,O=Z.door;S(h,r.x0,D.x0,0,30,r.z1),S(h,D.x1,O.x0,0,30,r.z1),S(h,O.x1,r.x1,0,30,r.z1),S(h,D.x0,D.x1,26.5,30,r.z1),S(g,r.x0,r.x1,30,r.h,r.z1),_.add(X.plane(1,1),{pos:[(r.x0+r.x1)/2,r.h,(r.z0+r.z1)/2],rot:[Qf,0,0],scale:[r.x1-r.x0,r.z1-r.z0,1]});let k=new tf,A=(e,t,n,r,i,a)=>k.add(X.box(1,1,1),{pos:[(e+t)/2,i,(n+r)/2],scale:[Math.max(.25,t-e),.7,Math.max(.25,r-n)],color:a,rough:.2});for(let[e,t]of[[29.65,0xb7261c],[28.95,0xf1eadb],[28.25,3112262]])A(r.x0,r.x1,r.z0,r.z0+.12,e,t),A(r.x0,r.x0+.12,r.z0,r.z1,e,t),A(r.x1-.12,r.x1,r.z0,r.z1,e,t),A(r.x0,r.x1,r.z1-.12,r.z1,e,t);let ee=(e,t,n,r)=>k.add(X.box(1,1,1),{pos:[(e+t)/2,.45,(n+r)/2],scale:[Math.max(.5,t-e),.9,Math.max(.5,r-n)],color:3090984,rough:.5});ee(r.x0,r.x1,r.z0,r.z0+.4),ee(r.x0,r.x0+.4,r.z0,r.z1),ee(r.x1-.4,r.x1,r.z0,r.z1),ee(r.x0,D.x0,r.z1-.4,r.z1),ee(O.x1,r.x1,r.z1-.4,r.z1),ee(D.x1,O.x0,r.z1-.4,r.z1);for(let e=r.x0+22;e<r.x1;e+=34)k.add(X.box(2.4,3,r.z1-r.z0),{pos:[e,r.h-1.5,(r.z0+r.z1)/2],color:3877404,rough:.8});k.add(X.cyl(2.3,2.3,r.x1-r.x0-4,14),{pos:[(r.x0+r.x1)/2,39,-62],rot:[0,0,Qf],color:0xaab0b5,rough:.35,metal:1});for(let e=r.x0+12;e<r.x1;e+=30)k.add(X.torus(2.38,.16,5,16),{pos:[e,39,-62],rot:[0,Qf,0],color:$.steelDark,rough:.4,metal:1});k.add(X.cyl(.5,.5,r.x1-r.x0-4,8),{pos:[(r.x0+r.x1)/2,41.5,10],rot:[0,0,Qf],color:0xb7532b,rough:.35,metal:1}),k.add(X.cyl(.35,.35,r.x1-r.x0-4,8),{pos:[(r.x0+r.x1)/2,41.8,11.6],rot:[0,0,Qf],color:9413552,rough:.35,metal:1}),k.add(X.box(1.2,O.h+1,1.6),{pos:[O.x0-.2,(O.h+1)/2,r.z1],color:5913122,rough:.6}),k.add(X.box(1.2,O.h+1,1.6),{pos:[O.x1+.2,(O.h+1)/2,r.z1],color:5913122,rough:.6}),k.add(X.box(O.x1-O.x0+2.6,1.4,1.6),{pos:[(O.x0+O.x1)/2,O.h+.7,r.z1],color:5913122,rough:.6}),S(h,O.x0,O.x1,O.h+1.2,30,r.z1);let te=new tf,j=X.lathe([[0,2.35],[.6,2.35],[2.9,.45],[3.1,0],[3.25,0],[3,.5],[.75,2.5],[.5,2.9],[.28,3.2]],20),ne=(e,n,i=26.5,a=2052416)=>{te.add(X.cyl(.07,.07,r.h-i-3,5),{pos:[e,(r.h+i+3)/2,n],color:1710618,rough:.6}),te.add(j,{pos:[e,i,n],color:a,rough:.25,paint:(e,t,n,r,i,a,o)=>{i<-.15&&o.setRGB(.9,.82,.62)}}),te.add(X.sphere(.72,12,9),{pos:[e,i+1.25,n],color:0xffd9a0,rough:1,emit:10}),t.shafts.push({x:e,y:i+.4,z:n,r:9.5,h:i+.4,color:[1,.78,.5],a:.05}),t.practicals.push({x:e,y:i-3,z:n,color:0xffc48a,intensity:380,flicker:.03})};for(let e of[Z.aisleN,Z.aisleS,Z.aisleP])for(let t=-92;t<=80;t+=28.5)ne(t+(e===Z.aisleS?14:0),e,26.5,e===Z.aisleS?9186082:2052416);let M=new tf,N=new tf,re=Z.hot.z0,ie=Z.hot.z1,P=(re+ie)/2,ae=(e,n,r)=>{M.add(X.torus(1.5,.13,5,16),{pos:[e,13.42,n],rot:[Qf,0,0],color:1776414,rough:.6,metal:.5});for(let t=0;t<4;t++)M.add(X.box(1.7,.2,.22),{pos:[e+Math.cos(t*Qf)*.95,13.42,n+Math.sin(t*Qf)*.95],rot:[0,-t*Qf,0],color:1776414,rough:.6,metal:.5});if(M.add(X.cyl(.62,.7,.24,10),{pos:[e,13.2,n],color:2894896,rough:.5,metal:.6}),r)for(let r=0;r<8;r++)t.flames.push({x:e+Math.cos(r*Zf/4)*.82,y:13.26,z:n+Math.sin(r*Zf/4)*.82,s:.55,tilt:r*Zf/4})},F=(e,n=9.6)=>{M.add(X.rbox(n,6.6,.5,.2,2),{pos:[e,4.9,ie+.12],color:0x9aa1a6,rough:.35,metal:1}),M.add(X.rbox(n-3.4,2.9,.2,.25,2),{pos:[e,5.5,ie+.36],color:0xff7a22,rough:.12,emit:1.6,color2:0xffb04a}),M.add(X.capsule(.22,n-1.6,8,3),{pos:[e,8.55,ie+.9],rot:[0,0,Qf],color:$.steel,rough:.2,metal:1});for(let t of[-1,1])M.add(X.cyl(.14,.14,.8,6),{pos:[e+t*(n/2-1),8.55,ie+.5],rot:[Qf,0,0],color:$.steel,rough:.3,metal:1});t.practicals.push({x:e,y:5.5,z:ie+5,color:0xff7a2a,intensity:260,flicker:.12})},oe=(e,t=5,n=9)=>{M.add(X.box(11.7,2.1,.3),{pos:[e,10.75,ie+.05],color:9212824,rough:.4,metal:1});for(let r=0;r<t;r++){let i=e-n/2+(r+.5)*(n/t);M.add(X.cyl(.46,.5,.5,10),{pos:[i,10.75,ie+.42],rot:[Qf,0,0],color:1908e3,rough:.45}),M.add(X.box(.1,.52,.12),{pos:[i,10.95,ie+.68],color:0xd93a2a,rough:.4})}},se=(e,t=11.7)=>{M.add(X.rbox(t,12.2,ie-re-.3,.22,2),{pos:[e,6.7,P+.1],color:0xb9c0c5,rough:.36,metal:1});for(let n of[-1,1])for(let r of[-1,1])M.add(X.cyl(.4,.5,.7,8),{pos:[e+n*(t/2-.8),.35,P+r*4.6],color:2763309,rough:.5});M.add(X.box(t+.2,.45,ie-re+.2),{pos:[e,12.9,P],color:3487034,rough:.5,metal:.7})},I=[`range`,`range`,`griddle`,`range`,`boiler`,`range`,`fryer`,`range`,`range`,`fridge`,`range`],ce=[`stock`,`pan`,`sauce`,`none`,`pan`,`stock`,`sauce`,`pan`],le=0;I.forEach((e,r)=>{let i=Z.hot.x0+6+r*12.2;if(se(i),e===`range`){F(i),oe(i);for(let[e,r]of[[-2.9,-2.8],[2.9,-2.8],[-2.9,2.9],[2.9,2.9]]){let a=ce[le++%ce.length],o=i+e,s=P+r;ae(o,s,a!==`none`),a===`stock`?(Tf(N,o,13.5,s,{r:2,h:3.2,inside:n()<.5?0xb53a1a:0xd9c690,color:n()<.4?$.copper:$.steel}),t.steam.push({x:o,y:17,z:s,rate:2.4,size:2.4})):a===`pan`?(Df(N,o,13.5,s,{ry:-Qf+(n()-.5)*.8,food:n.pick([0xc8752a,0xb0301a,0xd9b04a])}),t.steam.push({x:o,y:14.4,z:s,rate:1.2,size:1.5}),n()<.6&&t.practicals.push({x:o,y:17,z:s+3,color:0xff8a30,intensity:420,flicker:.4,flare:!0})):a===`sauce`&&(Ef(N,o,13.5,s,{ry:-Qf+(n()-.5)*.9,color:n()<.5?$.copper:$.steel,inside:0xb8200f}),t.steam.push({x:o,y:15.2,z:s,rate:1.4,size:1.6}))}}else if(e===`griddle`){oe(i,3,8),M.add(X.rbox(10.6,.5,9.4,.15,1),{pos:[i,13.3,P],color:4868687,rough:.28,metal:1}),M.add(X.rbox(9.6,5.6,.4,.2,1),{pos:[i,5,ie+.1],color:0x9aa1a6,rough:.4,metal:1});for(let e=0;e<5;e++)N.add(X.cyl(.9,.9,.28,10),{pos:[i-3.4+e*1.7,13.7,P-1+e%2*2.4],color:e%2?8010268:9390626,rough:.6});t.steam.push({x:i,y:14.2,z:P,rate:2.2,size:2.2})}else if(e===`boiler`){oe(i,2,6),M.add(X.rbox(9.6,5.6,.4,.2,1),{pos:[i,5,ie+.1],color:0x9aa1a6,rough:.4,metal:1}),M.add(X.box(9.4,.3,8.4),{pos:[i,13.28,P],color:0x9fc4c9,rough:.05});for(let e of[-2.4,2.4])for(let t of[-2,2])N.add(X.cyl(1.5,1.3,1.4,12,!0),{pos:[i+e,13.9,P+t],color:$.steel,rough:.3,metal:1}),N.add(X.capsule(.12,1.8,6,2),{pos:[i+e,14.9,P+t+1.6],rot:[.9,0,0],color:1776414,rough:.5});t.steam.push({x:i-2,y:14.5,z:P,rate:3.2,size:3}),t.steam.push({x:i+2,y:14.5,z:P,rate:3.2,size:3})}else if(e===`fryer`){oe(i,2,6),M.add(X.rbox(9.6,5.6,.4,.2,1),{pos:[i,5,ie+.1],color:0x9aa1a6,rough:.4,metal:1});for(let e of[-2.6,2.6])M.add(X.box(4.4,.3,8.2),{pos:[i+e,13.26,P],color:0xc98a1c,rough:.08}),N.add(X.box(3.6,1.2,3.6),{pos:[i+e,13.9,P-1.5],color:9278617,rough:.4,metal:1}),N.add(X.capsule(.13,3,6,2),{pos:[i+e,14.6,P+2.2],rot:[Qf-.3,0,0],color:1776414,rough:.5});t.steam.push({x:i,y:14.3,z:P,rate:1.6,size:2})}else if(e===`fridge`){for(let e of[-2.9,2.9])M.add(X.rbox(5.4,9.6,.4,.2,1),{pos:[i+e,6.2,ie+.1],color:0xa9b0b5,rough:.35,metal:1}),M.add(X.capsule(.2,4,8,2),{pos:[i+e-Math.sign(e)*2,6.4,ie+.7],color:$.steel,rough:.2,metal:1});Ff(N,i,13.15,P+1.5,{w:8,d:5}),lf(N,i-2,13.47,P+2),lf(N,i-.9,13.47,P+1),ff(N,i+1.5,13.47,P+2.2),pf(N,i+2.8,13.47,P+.8,1,$.pepperY),Of(N,i,13.15,P-3.2,{r:1.8})}});let ue=Z.hot.x0-1,de=Z.hot.x1+1.5,fe=(ue+de)/2,pe=de-ue;x(v,ue,de,13,23.4,re+.25),T(v,ue,de,23.2,23.6,re+.2,re+4.6);for(let e=ue+3;e<de-2;e+=3.6){let t=n();t<.2?Af(N,e,23.6,re+2.4,n.int(4,9),1.7):t<.36?Of(N,e,23.6,re+2.4,{r:1.5,h:1.2,color:$.ceramic,metal:0,rough:.2,seg:12}):t<.56?xf(N,e,23.6,re+2.2,{content:n.pick([$.sauce,$.olive,0xd9a43a,6962462])}):t<.72?bf(N,e,23.6,re+2.3,{color:n.pick([$.plasticR,$.plasticY,$.plasticG])}):t<.86?vf(N,e,23.6,re+2.2,{h:3.4,color:n.pick([$.glassG,$.oil,5909010])}):yf(N,e,23.6,re+2.3,.9)}M.add(X.box(pe,9,.8),{pos:[fe,34,ie+3.6],color:0xc5cace,rough:.3,metal:1}),M.add(X.box(pe,.8,ie-re+4),{pos:[fe,38.4,P+1.8],color:0xb4babe,rough:.35,metal:1}),M.add(X.box(pe,1,1.4),{pos:[fe,29.6,ie+3.4],color:0xdfe3e6,rough:.25,metal:1});for(let e of[ue,de])M.add(X.box(.8,9,ie-re+4),{pos:[e,34,P+1.8],color:0xc5cace,rough:.3,metal:1});M.add(X.box(pe-2,6,.6),{pos:[fe,33,P-1.5],rot:[.5,0,0],color:5593437,rough:.5,metal:1});for(let e=ue+10;e<de-6;e+=20)M.add(X.box(8,.25,.8),{pos:[e,30,ie+1.6],color:0xffe2b8,rough:1,emit:4}),t.practicals.push({x:e,y:27,z:ie+2,color:0xffd4a0,intensity:300,flicker:.02});for(let e=Z.hot.x0+4;e<Z.hot.x1-6;e+=23)k.add(X.rbox(20,.22,6.5,.1,1),{pos:[e+9,.11,ie+4.4],color:1579034,rough:.9});let L=Z.A,me=new tf,he=new tf;T(v,L.x0,L.x1,L.top-.7,L.top,L.z0,L.z1),T(v,L.x0+1,L.x1-1,3.4,3.8,L.z0+1,L.z1-1),me.add(X.box(L.x1-L.x0-.6,1.4,.3),{pos:[(L.x0+L.x1)/2,L.top-1.4,L.z0+.4],color:0xaeb5ba,rough:.35,metal:1}),me.add(X.box(L.x1-L.x0-.6,1.4,.3),{pos:[(L.x0+L.x1)/2,L.top-1.4,L.z1-.4],color:0xaeb5ba,rough:.35,metal:1});for(let e=L.x0+1;e<=L.x1-.9;e+=(L.x1-L.x0-2)/6)for(let t of[L.z0+1,L.z1-1])me.add(X.cyl(.5,.5,L.top-1,10),{pos:[e,(L.top-.4)/2+.2,t],color:0xc3c9cd,rough:.28,metal:1}),me.add(X.cyl(.7,.8,.5,10),{pos:[e,.25,t],color:2302758,rough:.6});for(let e=L.x0+5;e<L.x1-4;e+=7.5){let t=n(),r=(L.z0+L.z1)/2+(n()-.5)*6;if(t<.3)Tf(me,e,3.8,r,{r:2.6,h:4.2,lid:n()<.6,seg:14,color:n()<.3?$.copper:$.steel});else if(t<.5)Cf(me,e,3.8,r,{w:5.5,h:3.6,d:7,ry:(n()-.5)*.3});else if(t<.7)me.add(X.rbox(5.4,3.6,7.4,.3,2),{pos:[e,5.6,r],color:0xe8ebe6,rough:.35}),me.add(X.rbox(5.7,.5,7.7,.2,1),{pos:[e,7.55,r],color:n.pick([$.plasticB,$.plasticR,$.plasticG]),rough:.4});else if(t<.85)for(let t=0;t<4;t++)Of(me,e,3.8+t*.42,r,{r:2.4,h:1.7,seg:14});else Sf(me,e,3.8,r,{ry:n()*3,s:.9})}let ge=(e,t,r,i,a)=>{let o=Math.floor(a*11),s=(n()-.5)*.5;switch(o){case 0:Ff(e,t,13,r,{w:4.4,d:3,ry:s}),lf(e,t-1.1,13.32,r+.3,1,!0),lf(e,t+.1,13.32,r-.5,.9,!0),lf(e,t+1.2,13.32,r+.5,1.05,!0);break;case 1:Of(e,t,13,r,{r:1.9,h:1.5});for(let n=0;n<5;n++)uf(e,t+Math.cos(n*1.3)*.8,13.7+(n>2?.55:0),r+Math.sin(n*1.3)*.8,1,n);break;case 2:vf(e,t-.8,13,r,{color:$.oil,h:4.2,cap:3103260}),vf(e,t+.5,13,r+.6,{color:$.glassG,h:4.6}),yf(e,t+1.5,13,r-.6);break;case 3:_f(e,t,13,r,1.15,a*10),df(e,t+1.6,13,r+.9,1),df(e,t+1.9,13,r-.2,.9);break;case 4:Rf(e,t,13,r,{r:1.9,h:1.25,cut:!0}),e.push([t+2.1,13,r+.6*i],[0,.9,0]),zf(e,{len:1.7,w:1.3,h:1}),e.pop();break;case 5:Ff(e,t,13,r,{w:5.6,d:2.6,ry:s*.4,color:$.wood}),Bf(e,t,13.32,r,{len:4.4,ry:s*.4});break;case 6:Lf(e,t-.9,13,r,{ry:.3}),Lf(e,t+1.4,13,r+.5*i,{ry:-.5,s:.9});break;case 7:Af(e,t,13,r,8,1.8),pf(e,t+2.4,13,r,1,$.pepperR,1),pf(e,t+3.3,13,r+.7,.9,$.pepperY,2);break;case 8:ff(e,t-1,13,r),ff(e,t,13,r+.8,.9),mf(e,t+1.6,13,r-.3,1,.5),hf(e,t+.4,13,r-1.1,1,.2);break;case 9:Tf(e,t,13,r,{r:1.7,h:2.2,color:$.copper,seg:20}),jf(e,t+.6,17.6,r,{rz:.25});break;default:Wf(e,t,13.05,r,1.2),Hf(e,t-.7,13.1,r,1),Hf(e,t+.8,13.1,r+.5,1),Vf(e,t+1.9,13,r-.5),Vf(e,t+2.4,13,r+.2)}};for(let e=L.x0+9;e<L.x1-15;e+=6.2)ge(he,e+(n()-.5),L.z0+2.4,1,n()),ge(he,e+3+(n()-.5),L.z1-2.4,-1,n());for(let e=L.x0+4;e<L.x1-6;e+=3.1){let t=Z.tableZ+(n()-.5)*7.5,r=n();if(r<.45)he.add(X.sphere(1,16,4),{pos:[e,13.004,t],rot:[0,n()*3,0],scale:[.3+n()*.5,.008,.2+n()*.35],color:0xbfbfbb,rough:.9});else if(r<.7)for(let r=0;r<4;r++)he.add(X.sphere(.09+n()*.08,5,4),{pos:[e+(n()-.5)*1.6,13.06,t+(n()-.5)*1.2],color:n()<.5?$.bread:$.cheese,rough:.8});else r<.85&&gf(he,e,13.04,t,.3+n()*.2,n()*6,.05)}for(let e of[Z.tableZ-4.6,Z.tableZ+4.6]){me.add(X.cyl(.22,.22,96,8),{pos:[6,31,e],rot:[0,0,Qf],color:2829102,rough:.5,metal:.8});for(let t=-40;t<=52;t+=23)me.add(X.cyl(.12,.12,r.h-31,5),{pos:[t,(r.h+31)/2,e],color:2829102,rough:.5});for(let t=-38;t<=50;t+=4.4){let r=n(),i=t+(n()-.5);me.add(X.torus(.3,.06,4,8,Zf*1.4),{pos:[i,30.5,e],rot:[0,Qf,.4],color:2829102,rough:.5,metal:.8}),r<.4?(me.push([i,30.3,e],[0,Qf+(n()-.5)*.4,-Qf]),Df(me,-4.3-1.9,-.6,0,{r:1.9,color:$.copper,metal:1,rough:.22}),me.pop()):r<.65?(me.push([i,30.3,e],[0,Qf+(n()-.5)*.4,-Qf]),Ef(me,-3.8-1.4,-1.2,0,{r:1.4,h:1.5,color:$.copper}),me.pop()):r<.85?jf(me,i,30.2,e,{ry:n()*3}):Mf(me,i,30.2,e,{ry:n()*3})}}let R=Z.B,_e=new tf,z=new tf;T(y,R.x0-.6,R.x1+.6,R.top-.9,R.top,R.z0-.6,R.z1+.6),T(b,R.x0,R.x1,.9,R.top-.9,R.z0,R.z1),_e.add(X.box(R.x1-R.x0-1,.9,R.z1-R.z0-1.2),{pos:[(R.x0+R.x1)/2,.45,(R.z0+R.z1)/2],color:1905938,rough:.8});for(let e=R.x0+3.75;e<R.x1-2;e+=7.5)for(let[t,n]of[[R.z0,-1],[R.z1,1]])T(b,e-3.3,e+3.3,1.7,R.top-1.7,t+(n>0?0:-.3),t+(n>0?.3:0),{uvScale:1/6.5}),_e.add(X.sphere(.28,8,6),{pos:[e+2.5,7.4,t+n*.5],color:$.brass,rough:.25,metal:1});for(let e=R.x0+6;e<R.x1-5;e+=8.5){let t=R.z0+4+(n()-.5)*3,r=n();if(r<.2)Wf(z,e,R.top+.05,t,1.8),Uf(z,e-.5,R.top+.1,t,1.3),Uf(z,e+1.7,R.top+.1,t+.8,1);else if(r<.4){for(let n=0;n<6;n++)Hf(z,e+n%3*1.5-1.5,R.top,t+Math.floor(n/3)*1.5,1.05);Wf(z,e,R.top+.02,t+.6,2.3)}else if(r<.55){Of(z,e,R.top,t,{r:2.2,h:1.7,color:$.ceramic,metal:0,rough:.2});for(let n=0;n<7;n++)Vf(z,e+Math.cos(n)*.9,R.top+.75,t+Math.sin(n)*.9,1,n%2?$.egg:0xd9b38a)}else if(r<.7)z.push([e,R.top+.45,t],[0,n()*3,0]),Pf(z),z.pop(),Wf(z,e+1,R.top+.02,t-1,1.4);else if(r<.85){Cf(z,e,R.top,t,{w:5,h:2.6,d:6,ry:(n()-.5)*.4});for(let n=0;n<5;n++)Hf(z,e-1.5+n%3*1.4,R.top+2.2,t-1+Math.floor(n/3)*1.6,1.1)}else Sf(z,e,R.top,t,{s:.75,ry:n()*3}),Wf(z,e+2.4,R.top+.02,t+1.2,1.3)}{let e=R.z0+3.5;for(let t of[-3.2,3.2])z.add(X.cyl(.18,.18,6.4,6),{pos:[-8+t,R.top+3.2,e],color:$.woodLight,rough:.6});for(let t=0;t<3;t++){z.add(X.cyl(.12,.12,6.8,6),{pos:[-8,R.top+3.2+t*1.5,e],rot:[0,0,Qf],color:$.woodLight,rough:.6});for(let n=0;n<9;n++)z.add(X.box(.34,2.3+ep(n,t)*.8,.05),{pos:[-10.8+n*.7,R.top+3.2+t*1.5-1.2,e],color:$.pasta,rough:.6})}let t=R.z0+3.4;z.add(X.rbox(4.2,2.6,3,.25,2),{pos:[22,R.top+1.7,t],color:0xcfd4d8,rough:.18,metal:1}),z.add(X.box(4.6,.4,3.4),{pos:[22,R.top+.2,t],color:0xb22a20,rough:.35}),z.add(X.cyl(.5,.5,3.6,12),{pos:[22,R.top+2.4,t+.3],rot:[0,0,Qf],color:0xe9edf0,rough:.12,metal:1}),z.add(X.capsule(.13,1.6,6,2),{pos:[24.6,R.top+1.9,t],rot:[0,0,.5],color:$.steel,rough:.2,metal:1}),z.add(X.sphere(.34,8,6),{pos:[25.1,R.top+2.8,t],color:1908e3,rough:.4}),z.add(X.box(3.2,.06,4.4),{pos:[22,R.top+1.4,t+2.6],rot:[.25,0,0],color:$.pasta,rough:.6})}let ve=new tf,ye=new tf;T(v,D.x0,D.x1,D.top-.6,D.top,D.z0,D.z1+1.5),ve.add(X.box(D.x1-D.x0,D.top-1.2,.5),{pos:[(D.x0+D.x1)/2,(D.top-1.2)/2+.6,D.z0+.3],color:0xb1b8bd,rough:.34,metal:1}),ve.add(X.box(D.x1-D.x0,.6,9.4),{pos:[(D.x0+D.x1)/2,.3,D.z0+4.8],color:2433567,rough:.7});for(let e=D.x0+7;e<D.x1;e+=14)ve.add(X.box(.3,D.top-2,.2),{pos:[e,D.top/2,D.z0+.02],color:8357772,rough:.4,metal:1}),ve.add(X.capsule(.18,3,6,2),{pos:[e-3,9.6,D.z0-.2],rot:[0,0,Qf],color:$.steel,rough:.2,metal:1});T(v,D.x0,D.x1,24.2,24.7,D.z0+1,D.z0+7);for(let e=D.x0+2;e<=D.x1-1;e+=19.4)ve.add(X.cyl(.35,.35,11.4,8),{pos:[e,D.top+5.7,D.z0+1.6],color:$.steel,rough:.25,metal:1});for(let e=D.x0+8;e<D.x1-4;e+=13.6)ve.add(X.box(10.6,.9,2.4),{pos:[e,23.7,D.z0+4],color:5593437,rough:.4,metal:1}),ve.add(X.capsule(.3,9,8,3),{pos:[e,23.1,D.z0+4],rot:[0,0,Qf],color:0xff7a26,rough:1,emit:11}),t.shafts.push({x:e,y:23,z:D.z0+4,r:5.2,h:9.8,color:[1,.5,.16],a:.11,sx:1.9}),t.practicals.push({x:e,y:20,z:D.z0+1,color:0xff8a36,intensity:330,flicker:.04}),n()<.55?Gf(ye,e-2.6,D.top,D.z0+4.6,1,e):Kf(ye,e-2.6,D.top,D.z0+4.6,.95,e),n()<.7&&Gf(ye,e+2.4,D.top,D.z0+4.2,1,e*2),Af(ye,e+5.6,D.top,D.z0+7.2,n.int(3,8),1.8);ve.add(X.box(D.x1-D.x0-8,.3,.3),{pos:[(D.x0+D.x1)/2,23.9,D.z0+.9],color:$.steel,rough:.25,metal:1});for(let e=D.x0+6;e<D.x1-5;e+=2.1)n()<.65&&ve.add(X.box(1,2.2+n()*1.4,.03),{pos:[e,22.7-n()*.4,D.z0+.9],rot:[(n()-.5)*.2,0,(n()-.5)*.08],color:n()<.2?0xf4d77a:$.paper,rough:.8});let be=new tf;be.add(X.plane(1,1),{pos:[(D.x0+D.x1)/2,20,r.z1+33],rot:[0,Zf,0],scale:[D.x1-D.x0+40,40,1],color:0xffb060,color2:0xffe0a8,rough:1,emit:1.5});for(let e=D.x0+10;e<D.x1;e+=24){be.add(X.box(13,22,3),{pos:[e,11,r.z1+30],color:3810326,rough:.9});for(let t=0;t<4;t++)for(let n=0;n<5;n++)be.add(X.cyl(.5,.4,1.8,6),{pos:[e-4.4+n*2.2,5.4+t*5,r.z1+28.4],color:7027230,rough:.2})}C(g,r.z1,r.z1+34,0,44,D.x0-12),w(g,r.z1,r.z1+34,0,44,D.x1+6),_.add(X.plane(1,1),{pos:[(D.x0+D.x1)/2,30,r.z1+17],rot:[Qf,0,0],scale:[D.x1-D.x0+20,34,1]});let xe=new tf;xe.add(X.rbox(1.4,30,15,.3,2),{pos:[r.x0+.5,15,-42],color:0xc9cfd3,rough:.3,metal:1}),xe.add(X.box(.5,31.5,17),{pos:[r.x0+.3,15.7,-42],color:9081238,rough:.4,metal:1}),xe.add(X.capsule(.35,4.6,8,3),{pos:[r.x0+2.2,14,-36.4],color:$.steel,rough:.2,metal:1}),xe.add(X.rbox(.3,5,5,.3,1),{pos:[r.x0+1.25,22,-42],color:0x9fd8ff,rough:.1,emit:2.2}),t.practicals.push({x:r.x0+6,y:20,z:-42,color:9425151,intensity:260,flicker:.02});let Se=(e,t,r,i,a,o=4,s=1)=>{for(let n of[t,r])for(let t of[0,a*s])e.add(X.cyl(.22,.22,30,6),{pos:[n,15,i+t],color:$.steelDark,rough:.4,metal:1});for(let c=0;c<o;c++){let o=2.5+c*7.5;e.add(X.box(r-t,.25,a),{pos:[(t+r)/2,o,i+a*s/2],color:0xa6adb2,rough:.4,metal:1});for(let c=t+2.4;c<r-1.5;){let t=n(),r=i+a*s/2;if(t<.25)wf(e,c+1.4,o+.12,r,{w:4.6,h:3.4+n()*2,d:a*.8,ry:(n()-.5)*.15}),c+=5.4;else if(t<.5){for(let t=0;t<2;t++)for(let i=0;i<2;i++)bf(e,c+t*1.7,o+.12+i*1.75,r,{color:n.pick([$.plasticR,$.plasticY,$.plasticG,$.plasticB])});c+=4}else if(t<.7){for(let t=0;t<3;t++)xf(e,c+t*1.6,o+.12,r+(n()-.5),{content:n.pick([$.sauce,$.olive,0xd9a43a,0xe8d9a0])});c+=5.4}else if(t<.85){for(let t=0;t<3;t++)vf(e,c+t*1.3,o+.12,r,{h:3.8,color:n.pick([$.glassG,$.oil,$.wine])});c+=4.6}else Sf(e,c+2.2,o+.12,r,{s:.8,ry:Qf}),c+=5.6}}};Se(xe,r.x0+3,r.x0+30,r.z0+.8,6,4,1),Se(xe,r.x0+1,r.x0+1+.01+5.5,-8,20,4,1),Cf(xe,r.x0+7,0,-70,{w:7,h:4.5,d:9,ry:.1}),Cf(xe,r.x0+7.4,4.5,-70.4,{w:6.4,h:4,d:8,ry:-.12}),Sf(xe,r.x0+17,0,-72,{ry:.3}),Sf(xe,r.x0+22,0,-70.5,{ry:-.4,s:.95}),Sf(xe,r.x0+19,4.2,-71.5,{ry:1.2,s:.85}),Yf(xe,r.x0+5,0,-22,.6),Jf(xe,r.x0+6,0,-8,{color:4147282}),Jf(xe,r.x0+6.5,0,.5,{color:3107654}),qf(xe,-72,0,-70,{h:8});let Ce=new tf;T(v,r.x1-11,r.x1,12.4,13,-34,6),Ce.add(X.box(10.5,11,39),{pos:[r.x1-5.5,6.2,-14],color:0xaeb5ba,rough:.36,metal:1});for(let e of[-26,-14])Ce.add(X.box(7,.3,8.5),{pos:[r.x1-5.5,13.02,e],color:3816768,rough:.2,metal:1});Ce.add(X.torus(2.2,.28,6,14,Zf),{pos:[r.x1-1.8,15.5,-20],rot:[0,Qf,0],color:$.steel,rough:.15,metal:1}),Ce.add(X.cyl(.28,.28,2.6,8),{pos:[r.x1-1.8,14.3,-17.8],color:$.steel,rough:.15,metal:1});for(let e=0;e<3;e++)Af(Ce,r.x1-6,13,-4+e*4.2,n.int(6,14),1.9);Tf(Ce,r.x1-5,13,3,{r:2.4,h:3.4}),Tf(Ce,r.x1-5.4,16.6,3.2,{r:2,h:2.8,color:$.copper}),Se(Ce,r.x1-7,r.x1-1,-76,22,4,1),Jf(Ce,r.x1-6,0,14),k.add(X.rbox(14,.22,20,.1,1),{pos:[Z.chef.x+4,.11,Z.chef.z],color:1579034,rough:.9});let B=Z.corr,we=new tf,Te=new rf(1/30),Ee=i(yd(),{color:0xa9b79a,envMapIntensity:.3});C(h,B.z0,B.z1,0,18,B.x0),w(h,B.z0,B.z1,0,18,B.x1),C(Te,B.z0,B.z1,18,B.h,B.x0),w(Te,B.z0,B.z1,18,B.h,B.x1),Te.add(X.plane(1,1),{pos:[(B.x0+B.x1)/2,B.h,(B.z0+B.z1)/2],rot:[Qf,0,0],scale:[B.x1-B.x0,B.z1-B.z0,1]}),S(Te,B.x0,B.x1,30,B.h,B.z1),S(Te,B.x0,B.x0+3,0,30,B.z1),S(Te,B.x1-3,B.x1,0,30,B.z1),be.add(X.plane(1,1),{pos:[(B.x0+B.x1)/2,18,B.z1+58],rot:[0,Zf,0],scale:[90,50,1],color:0xffa24a,color2:0xffe6b0,rough:1,emit:2.2}),C(Te,B.z1,B.z1+60,0,44,B.x0-30),w(Te,B.z1,B.z1+60,0,44,B.x1+30);for(let e=B.z0+12;e<B.z1-4;e+=23)we.add(X.box(1.6,.5,9),{pos:[(B.x0+B.x1)/2,B.h-.5,e],color:9410194,rough:.5,metal:.6}),we.add(X.capsule(.32,7.6,8,3),{pos:[(B.x0+B.x1)/2,B.h-1.1,e],rot:[Qf,0,0],color:0xdfffe6,rough:1,emit:9}),t.practicals.push({x:(B.x0+B.x1)/2,y:B.h-6,z:e,color:0xd6ffe2,intensity:520,flicker:.1,group:`corr`});for(let[e,t]of[[B.x0+.5,1],[B.x1-.5,-1]])we.add(X.cyl(.4,.4,B.z1-B.z0,8),{pos:[e+t*.4,B.h-3,(B.z0+B.z1)/2],rot:[Qf,0,0],color:0xa8563a,rough:.4,metal:.8}),we.add(X.box(.5,.9,B.z1-B.z0),{pos:[e-t*.2,.45,(B.z0+B.z1)/2],color:3090984,rough:.5});let De=(e,t,r)=>{let i=r?B.x0+.6:B.x1-.6-4.6;for(let n of[e,t])for(let e of[0,4.6])we.add(X.cyl(.2,.2,26,6),{pos:[i+e,13,n],color:$.steelDark,rough:.4,metal:1});for(let r=0;r<4;r++){let a=1.6+r*6.4;we.add(X.box(4.6,.25,t-e),{pos:[i+2.3,a,(e+t)/2],color:0xa6adb2,rough:.4,metal:1});for(let r=e+1.8;r<t-1.4;){let e=n();if(e<.3)wf(we,i+2.3,a+.12,r+1.6,{w:3.8,h:3+n()*1.8,d:4.2,ry:(n()-.5)*.2}),r+=5;else if(e<.55){for(let e=0;e<2;e++)for(let t=0;t<2;t++)bf(we,i+1.4+t*1.7,a+.12,r+e*1.7,{color:n.pick([$.plasticR,$.plasticY,$.plasticG,$.plasticB])});r+=4}else if(e<.75){for(let e=0;e<3;e++)xf(we,i+2.3+(n()-.5),a+.12,r+e*1.6,{content:n.pick([$.sauce,$.olive,0xd9a43a])});r+=5.2}else if(e<.9){for(let e=0;e<3;e++)vf(we,i+2.3,a+.12,r+e*1.3,{h:3.6,color:n.pick([$.glassG,$.wine,$.oil])});r+=4.4}else Sf(we,i+2.3,a+.12,r+2,{s:.7}),r+=5}}};De(B.z0+26,B.z0+52,!0),De(B.z0+34,B.z0+58,!1),De(B.z0+66,B.z0+94,!0),De(B.z0+72,B.z0+98,!1);for(let e=0;e<3;e++){we.add(X.rbox(4.6,26,3.6,.2,1),{pos:[B.x1-2.2,13.4,B.z0+5+e*4.8],color:[6258575,7179932,5797253][e],rough:.45,metal:.4}),we.add(X.box(.2,1.4,.3),{pos:[B.x1-4.6,14,B.z0+6.4+e*4.8],color:$.steel,rough:.3,metal:1});for(let t=0;t<4;t++)we.add(X.box(.12,.2,2.4),{pos:[B.x1-4.56,22+t*.6,B.z0+5+e*4.8],color:2765624,rough:.6})}Yf(we,B.x1-3.2,0,B.z0+24,.8),we.add(X.cyl(1.9,1.9,.5,20),{pos:[B.x0+.3,27,B.z0+16],rot:[0,0,Qf],color:0xf2efe6,rough:.3}),we.add(X.torus(1.9,.18,5,20),{pos:[B.x0+.5,27,B.z0+16],rot:[0,Qf,0],color:1908e3,rough:.4}),we.add(X.rbox(1.6,4.4,1.6,.6,2),{pos:[B.x0+1.1,12,B.z0+22],color:0xc4201a,rough:.3});let Oe=new tf,V=(e,t)=>{Oe.add(X.box(3,.08,3),{pos:[e,.04,t],color:3816768,rough:.4,metal:1});for(let n=0;n<5;n++)Oe.add(X.box(2.6,.1,.22),{pos:[e,.07,t-1+n*.5],color:1447706,rough:.6})};V(-20,Z.aisleN+5),V(30,Z.aisleS-7),V(-30,Z.aisleP+6),V(40,Z.aisleN+5.5);for(let e=0;e<26;e++){let e=-95+n()*170,t=n.pick([Z.aisleN,Z.aisleS,Z.aisleP])+(n()<.5?-1:1)*(5+n()*2.6),r=n();r<.4?gf(Oe,e,.06,t,.8+n()*.6,n()*6,.05):r<.6?Oe.add(X.cyl(.45,.45,.07,10),{pos:[e,.04,t],color:$.tomato,rough:.3}):r<.8?Oe.add(X.sphere(.5,8,5),{pos:[e,.03,t],scale:[1.4,.06,1],color:$.flour,rough:.95}):df(Oe,e,0,t,.8)}let ke=(t,n=!0,r=!0)=>(t.castShadow=n,t.receiveShadow=r,e.add(t),t);return ke(m.mesh(a),!1,!0).name=`floor`,ke(h.mesh(o),!1,!0),ke(g.mesh(c),!1,!0),ke(_.mesh(l),!1,!1),ke(Te.mesh(Ee),!1,!1),ke(v.mesh(u),!0,!0),ke(y.mesh(d),!0,!0),ke(b.mesh(f),!0,!0),ke(k.mesh(Hd),!1,!0),ke(te.mesh(Ud),!1,!1),ke(M.mesh(Hd),!0,!0),ke(N.mesh(Hd),!0,!0),ke(me.mesh(Hd),!0,!0),ke(he.mesh(Hd),!0,!0),ke(_e.mesh(Hd),!0,!0),ke(z.mesh(Hd),!0,!0),ke(ve.mesh(Hd),!0,!0),ke(ye.mesh(Hd),!1,!0),ke(be.mesh(Hd),!1,!1),ke(xe.mesh(Hd),!0,!0),ke(Ce.mesh(Hd),!0,!0),ke(we.mesh(Hd),!0,!0),ke(Oe.mesh(Hd),!1,!0),{root:e,fx:t,mats:p}}var ep=(e,t)=>{let n=Math.sin(e*12.9898+t*78.233)*43758.5453;return n-Math.floor(n)},tp=class{constructor(e,t,n,r){this.fx=t,this.ps=n,this.lights=r,this.time=0;let i=new qt,a=new Ct,o=new G,s=new G,c=new Ii(.04,.3,1,7,3,!0);c.translate(0,.5,0),this.flameMat=new ho({uniforms:{time:{value:0}},vertexShader:`
        uniform float time; varying float vH; varying float vSeed;
        void main(){
          vH = position.y; vec3 p = position;
          vec4 ip = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          vSeed = fract(ip.x * 0.37 + ip.z * 0.71);
          p.x += (sin(time * 13.0 + vSeed * 40.0 + p.y * 5.0) * 0.10 + sin(time * 23.0 + vSeed * 17.0) * 0.05) * p.y;
          p.z += cos(time * 17.0 + vSeed * 29.0 + p.y * 4.0) * 0.08 * p.y;
          p.y *= 1.0 + 0.25 * sin(time * 19.0 + vSeed * 60.0);
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.0);
        }`,fragmentShader:`
        uniform float time; varying float vH; varying float vSeed;
        void main(){
          vec3 c = mix(vec3(0.25, 0.6, 3.2), vec3(5.5, 2.3, 0.35), smoothstep(0.05, 0.5, vH));
          float a = pow(1.0 - vH, 1.3) * (0.75 + 0.25 * sin(time * 31.0 + vSeed * 50.0 + vH * 12.0));
          gl_FragColor = vec4(c * a, 1.0);
        }`,blending:2,depthWrite:!1,side:2,transparent:!0});let l=t.flames;if(l.length){let t=new xi(c,this.flameMat,l.length);l.forEach((e,n)=>{i.compose(s.set(e.x,e.y,e.z),a.identity(),o.set(e.s,e.s*1.5,e.s)),t.setMatrixAt(n,i)}),t.frustumCulled=!1,t.renderOrder=20,e.add(t)}let u=new Ii(.08,1,1,22,1,!0);u.translate(0,-.5,0),this.shaftMat=new ho({vertexShader:`
        varying vec3 vN; varying vec3 vV; varying float vH; varying vec3 vC;
        void main(){
          vH = -position.y; vC = instanceColor;
          vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
          vN = normalize(normalMatrix * mat3(instanceMatrix) * normal);
          vV = -mv.xyz;
          gl_Position = projectionMatrix * mv;
        }`,fragmentShader:`
        varying vec3 vN; varying vec3 vV; varying float vH; varying vec3 vC;
        void main(){
          float f = abs(dot(normalize(vN), normalize(vV)));
          float a = f * f * mix(1.0, 0.12, vH) * smoothstep(0.0, 0.05, vH);
          gl_FragColor = vec4(vC * a, 1.0);
        }`,blending:2,depthWrite:!1,side:2,transparent:!0});let d=t.shafts;if(d.length){let t=new xi(u,this.shaftMat,d.length),n=new K;d.forEach((e,r)=>{i.compose(s.set(e.x,e.y,e.z),a.identity(),o.set(e.r*(e.sx||1),e.h,e.r)),t.setMatrixAt(r,i),t.setColorAt(r,n.setRGB(e.color[0]*e.a,e.color[1]*e.a,e.color[2]*e.a))}),t.frustumCulled=!1,t.renderOrder=19,e.add(t)}for(let e of t.practicals)r.practicals.push({x:e.x,y:e.y,z:e.z,color:new K(e.color),intensity:e.intensity,flicker:e.flicker??.1,seed:Math.random()*100,flare:e.flare,base:e.intensity,next:1+Math.random()*5,group:e.group});this.steamAcc=t.steam.map(()=>Math.random())}update(e,t){this.time+=e,this.flameMat.uniforms.time.value=this.time;let n=this.ps,r=n.scale,i=this.fx.steam;for(let a=0;a<i.length;a++){let o=i[a];if(!((o.x-t.x)**2+(o.z-t.z)**2>9025))for(this.steamAcc[a]+=e*o.rate*r;this.steamAcc[a]>1;)--this.steamAcc[a],n.emit({x:o.x+(Math.random()-.5)*o.size*.5,y:o.y,z:o.z+(Math.random()-.5)*o.size*.5,vx:(Math.random()-.5)*.8,vy:2.2+Math.random()*1.8,vz:(Math.random()-.5)*.8+.3,life:2.4+Math.random()*1.4,size:[o.size*.7,o.size*3.2],spin:(Math.random()-.5)*.8,color:[.95,.9,.82],color2:[.8,.78,.76],alpha:.11,tex:Math.random()<.5?wd.SMOKE:wd.PUFF,drag:.25,fadeIn:.25})}for(let t of this.lights.practicals)if(t.flare){if(t.next-=e,t.intensity=t.base*(.25+2.2*Math.max(0,t.burn||0)),t.burn>0){t.burn-=e*1.1;let i=Math.round(3*r);for(let e=0;e<i;e++)n.emit({x:t.x+(Math.random()-.5)*1.6,y:t.y-2.4,z:t.z-3+(Math.random()-.5)*1.6,vx:(Math.random()-.5)*1.5,vy:5+Math.random()*6,vz:(Math.random()-.5)*1.5,life:.35+Math.random()*.3,size:[1.6,.4],color:[6,2.6,.5],color2:[3,.5,.05],alpha:.8,add:1,tex:wd.PUFF,drag:.5})}t.next<=0&&(t.next=3.5+Math.random()*6,t.burn=1)}}},np={keyDirV:{value:new G(0,1,0)},keyCol:{value:new K(1,.86,.68)},time:{value:0},dither:{value:.07}},rp=new G;function ip(e,t,n,r,i){rp.copy(t).transformDirection(e.matrixWorldInverse),np.keyDirV.value.copy(rp),np.keyCol.value.copy(n).multiplyScalar(r),np.time.value=i}function ap(e={}){let t={vertexColors:!0,roughness:1,metalness:1,side:e.side??0},n=e.physical?new vo({...t,sheen:e.sheen??0,sheenRoughness:e.sheenRoughness??.5,sheenColor:new K(e.sheenColor??0xffffff),clearcoat:e.clearcoat??0,clearcoatRoughness:.15}):new _o(t),r=e.fur||null;r&&r.shell>0&&(n.alphaToCoverage=!0);let i={uDetail:{value:e.detail??0},uDetailScale:{value:e.detailScale??30},uTint:{value:new K(e.tint??0xffffff)}};return r&&Object.assign(i,{uShell:{value:r.shell},uFurLen:{value:r.len},uFurDensity:{value:r.density},uComb:r.comb,uLean:{value:r.lean??1}}),n.userData.uniforms=i,n.onBeforeCompile=e=>{Object.assign(e.uniforms,i,{uEnvDiffuse:Ld.envDiffuse,uKeyDirV:np.keyDirV,uKeyCol:np.keyCol,uDither:np.dither}),e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
attribute vec3 aPbr; attribute vec4 aMisc; varying vec3 vPbr; varying vec4 vMisc; varying vec3 vRest;
${r?`attribute vec3 aFlow; uniform float uShell; uniform float uFurLen; uniform vec3 uComb; uniform float uLean; varying vec3 vFlow; varying vec3 vFurT;`:``}`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vPbr = aPbr; vMisc = aMisc; vRest = position;`).replace(`#include <skinning_vertex>`,`#include <skinning_vertex>
${r?`{ // shells: push the surface out along the hair - which leans the way the coat lies, a little more towards the tip
  vec3 fl = aFlow;
  #ifdef USE_SKINNING
  fl = (skinMatrix * vec4(fl, 0.0)).xyz;
  #endif
  vec3 nrm = normalize(objectNormal);
  float furH = uShell * uFurLen * aMisc.z;
  vec3 dir = normalize(nrm + fl * (uLean * (0.4 + 0.8 * uShell)) + uComb * uShell);
  transformed += dir * furH;
  vFlow = aFlow; vFurT = normalize(normalMatrix * normalize(nrm + fl * uLean * 1.6));
}`:``}`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
uniform float uEnvDiffuse; uniform vec3 uKeyDirV; uniform vec3 uKeyCol; uniform float uDetail; uniform float uDetailScale; uniform vec3 uTint; uniform float uDither;
varying vec3 vPbr; varying vec4 vMisc; varying vec3 vRest;
${r?`uniform float uShell; uniform float uFurDensity; varying vec3 vFlow; varying vec3 vFurT;`:``}
float chHash(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float chNoise(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(chHash(i), chHash(i + vec3(1,0,0)), f.x), mix(chHash(i + vec3(0,1,0)), chHash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(chHash(i + vec3(0,0,1)), chHash(i + vec3(1,0,1)), f.x), mix(chHash(i + vec3(0,1,1)), chHash(i + vec3(1,1,1)), f.x), f.y), f.z); }`).replace(`#include <color_fragment>`,`#include <color_fragment>
diffuseColor.rgb *= uTint;
${r?`
float furMask = step(0.004, vMisc.z), furTip = 0.0;
{ // the coat: a field of soft blobs laid over the rest pose, stretched along the lie of the hair. Each shell keeps only
  // the blobs that are still "tall enough" there, so the islands shrink into tapering strands as the shells rise.
  vec3 q = vRest * uFurDensity, fl = vFlow / max(length(vFlow), 1e-4);
  q -= fl * dot(q, fl) * 0.62;
  float strand = chNoise(q) * 0.75 + chNoise(q * 2.3 + 11.0) * 0.25;
  float clump = chNoise(vRest * uFurDensity * 0.14 + 5.0);                       // tufts: neighbouring hairs share a length
  float h = uShell / (0.6 + 0.4 * clump);
  float th = mix(0.3, 0.8, h);
  float w = fwidth(strand) * 0.9 + 0.015;
  float a = smoothstep(th - w, th + w, strand);
  // far away the strands are smaller than a pixel: melt into even coverage instead of sparkling
  float avg = 1.0 - smoothstep(0.24, 0.76, th), px = length(fwidth(q));
  a = mix(a, avg * (1.0 - smoothstep(0.95, 1.05, h)), smoothstep(0.45, 1.3, px));
  a += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) * uDither;
  if (uShell > 0.0) { if (furMask < 0.5 || a < 0.06) discard; diffuseColor.a = a; }
  // dark at the roots (hairs shade each other), pale dusty tips, every tuft a slightly different tone
  float tone = mix(0.5, 1.12, pow(uShell, 0.65)) * (0.86 + 0.28 * clump);
  diffuseColor.rgb *= mix(1.0, tone, furMask);
  furTip = uShell * furMask;
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.12 + 0.035, smoothstep(0.55, 1.0, uShell) * furMask);
}`:``}`).replace(`#include <roughnessmap_fragment>`,`#include <roughnessmap_fragment>
roughnessFactor *= vPbr.x;`).replace(`#include <metalnessmap_fragment>`,`#include <metalnessmap_fragment>
metalnessFactor *= vPbr.y;`).replace(`#include <emissivemap_fragment>`,`#include <emissivemap_fragment>
totalEmissiveRadiance += diffuseColor.rgb * vPbr.z;`).replace(`#include <normal_fragment_maps>`,`#include <normal_fragment_maps>
${r?``:`
{ // fine grain, derived from the rest pose so it sticks to the skin as it moves: weave on cloth, pores on skin
  if (uDetail > 0.0) {
    vec3 dp = vRest * uDetailScale;
    float weave = sin(dp.x + dp.y) * sin(dp.y - dp.x + dp.z);
    float pores = chNoise(dp * 0.9) + 0.5 * chNoise(dp * 2.1) - 0.75;
    float strands = chNoise(vec3(dp.x * 1.6, dp.y * 0.12, dp.z * 1.6)) * 2.2 - 1.1;
    float hgt = mix(mix(weave, strands, step(0.5, vMisc.z)), pores * 1.4, vMisc.w);
    vec3 dpdx = dFdx(vViewPosition), dpdy = dFdy(vViewPosition);
    float dhx = dFdx(hgt), dhy = dFdy(hgt);
    vec3 r1 = cross(dpdy, normal), r2 = cross(normal, dpdx); float det = dot(dpdx, r1);
    float fade = 1.0 - smoothstep(0.35, 1.1, length(fwidth(dp)));       // melts away at a distance instead of shimmering
    vec3 sg = sign(det) * (dhx * r1 + dhy * r2) / max(abs(det), 1e-7);
    normal = normalize(normal - sg * (uDetail * fade / uDetailScale));
  }
}`}`).replace(`#include <lights_fragment_maps>`,`#include <lights_fragment_maps>
#if defined( RE_IndirectDiffuse )
iblIrradiance *= uEnvDiffuse;
#endif`).replace(`#include <aomap_fragment>`,`#include <aomap_fragment>
{ float cao = vMisc.x;
  ${r?`cao = mix(cao, 1.0, 0.45 * furMask);`:``}
  reflectedLight.indirectDiffuse *= cao; reflectedLight.indirectSpecular *= cao * cao; reflectedLight.directDiffuse *= mix(1.0, cao, 0.55); reflectedLight.directSpecular *= mix(1.0, cao, 0.7);
  float skin = vMisc.w, ndl = dot(normal, uKeyDirV);
  // light coming through thin flesh from behind
  float back = clamp(-ndl * 0.6 + 0.4, 0.0, 1.0) * vMisc.y * skin;
  reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.0, 0.34, 0.22) * uKeyCol * back * 0.24;
  // soft, warm terminator
  float wrap = clamp(ndl * 0.5 + 0.5, 0.0, 1.0) - clamp(ndl, 0.0, 1.0);
  reflectedLight.directDiffuse += diffuseColor.rgb * vec3(0.9, 0.22, 0.12) * uKeyCol * wrap * skin * 0.16;
  ${r?`
  { // hair shines in a band across the strands, not in a dot (Kajiya-Kay), and catches light along its fuzzy outline
    vec3 vd = normalize(vViewPosition), hv = normalize(uKeyDirV + vd), tn = normalize(vFurT);
    float th = dot(tn, hv), band = pow(sqrt(max(0.0, 1.0 - th * th)), 90.0);
    float lit = clamp(ndl * 0.7 + 0.45, 0.0, 1.0);
    reflectedLight.directSpecular += (diffuseColor.rgb * 0.6 + 0.12) * uKeyCol * band * lit * cao * (0.25 + 0.75 * furTip) * 0.55 * furMask;
    float rim = pow(1.0 - clamp(dot(normal, vd), 0.0, 1.0), 2.6);
    reflectedLight.directDiffuse += diffuseColor.rgb * (uKeyCol * 0.8 + vec3(0.2, 0.32, 0.5)) * rim * furTip * 0.5;
  }`:``}
}`)},n.customProgramCacheKey=()=>`char2`+(e.physical?`p`:`s`)+(r?r.shell>0?`F`:`f`:``)+(e.side||0),n}var op=null;function sp(){return op||(op=new ro(1,32,22)),op}function cp(e={}){let t=Bd(new vo({roughness:.22,metalness:0,clearcoat:1,clearcoatRoughness:.035,envMapIntensity:1.25})),n=new G(0,0,1),r=new G(0,.9,-.44),i=(e,t)=>new K(e??t),a={uLook:{value:n},uLid:{value:r},uIrisR:{value:e.irisR??.62},uPupil:{value:e.pupil??.4},uIris:{value:i(e.iris,7031326)},uIris2:{value:i(e.iris2??e.iris,0x9a6a22)},uSclera:{value:i(e.sclera,0xf1ece4)},uVeins:{value:e.veins??.5}};t.userData.look=n,t.userData.lid=r,t.userData.uniforms=a;let o=t.onBeforeCompile;return t.onBeforeCompile=(e,t)=>{o?.(e,t),Object.assign(e.uniforms,a),e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
varying vec3 vEyeN;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vEyeN = position;`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
varying vec3 vEyeN; uniform vec3 uLook; uniform vec3 uLid; uniform float uIrisR; uniform float uPupil; uniform vec3 uIris; uniform vec3 uIris2; uniform vec3 uSclera; uniform float uVeins;
float eyHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float eyNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(eyHash(i), eyHash(i + vec2(1,0)), f.x), mix(eyHash(i + vec2(0,1)), eyHash(i + vec2(1,1)), f.x), f.y); }`).replace(`#include <color_fragment>`,`#include <color_fragment>
float eyeGloss = 0.0;
{
  vec3 n = normalize(vEyeN);
  float ang = acos(clamp(dot(n, uLook), -1.0, 1.0)), t = ang / uIrisR, aa = fwidth(t) * 1.5 + 0.004;
  vec3 bx = normalize(cross(vec3(0.0, 1.0, 0.0), uLook)), by = cross(uLook, bx);
  float a = atan(dot(n, by), dot(n, bx));
  // white of the eye: warmer and veined towards the corners
  float edge = smoothstep(0.75, 1.55, acos(clamp(n.z, -1.0, 1.0)));
  float vein = smoothstep(0.62, 0.9, eyNoise(vec2(a * 5.0 + eyNoise(vec2(ang * 9.0, a * 3.0)) * 2.0, ang * 2.5))) * edge * uVeins;
  vec3 col = mix(uSclera, uSclera * vec3(1.0, 0.8, 0.76), edge * 0.6 + vein * 0.5);
  // iris: fibres running out from the pupil, a paler ring around it, a dark rim
  float fib = eyNoise(vec2(a * 9.0, t * 2.2)) * 0.6 + eyNoise(vec2(a * 23.0, t * 5.0)) * 0.4;
  vec3 ir = mix(uIris2, uIris, smoothstep(uPupil, 0.95, t)) * (0.62 + 0.75 * fib);
  ir = mix(ir, uIris2 * 1.25, (1.0 - smoothstep(0.0, 0.16, abs(t - uPupil - 0.1))) * 0.35);
  ir *= 1.0 - 0.82 * smoothstep(0.72, 1.0, t);
  // light pooling on the side of the iris away from the key light (what a real cornea does)
  ir *= 0.8 + 0.55 * smoothstep(-0.6, 0.9, -sin(a) * 0.8 + cos(a) * 0.3);
  col = mix(ir, col, smoothstep(1.0 - aa, 1.0 + aa, t));
  col = mix(vec3(0.012, 0.008, 0.006), col, smoothstep(uPupil - aa, uPupil + aa, t));
  // the lid's shadow
  float s = dot(n, uLid);
  col *= 1.0 - 0.62 * smoothstep(-0.42, 0.02, s);
  col *= 1.0 - 0.3 * smoothstep(0.55, 1.25, acos(clamp(n.z, -1.0, 1.0)));
  diffuseColor.rgb = col;
  eyeGloss = 1.0 - smoothstep(0.95, 1.25, t);
}`).replace(`#include <roughnessmap_fragment>`,`#include <roughnessmap_fragment>
roughnessFactor = mix(0.3, 0.1, eyeGloss);`).replace(`#include <emissivemap_fragment>`,`#include <emissivemap_fragment>
{ // the catch-light: a small bright window reflected high on the eye, wherever the camera is
  vec3 vn = normalize(vNormal), vd = normalize(vViewPosition), rf = reflect(-vd, vn);
  float c1 = pow(max(dot(rf, normalize(vec3(-0.42, 0.52, 0.74))), 0.0), 900.0), c2 = pow(max(dot(rf, normalize(vec3(0.35, -0.2, 0.9))), 0.0), 260.0);
  float open = 1.0 - smoothstep(-0.25, 0.0, dot(normalize(vEyeN), uLid));
  totalEmissiveRadiance += (vec3(1.0, 0.97, 0.9) * c1 * 5.0 + vec3(0.8, 0.9, 1.0) * c2 * 0.35) * open;
}`)},t.customProgramCacheKey=()=>`eye`,t}new rn,new G;function lp(e,t,n,r){let i=Math.cos(n);e.userData.look.set(Math.sin(t)*i,Math.sin(n),Math.cos(t)*i),e.userData.lid.set(0,Math.cos(r),-Math.sin(r))}var up=0xe0a09c,dp=`hipY.hipZ.pitch.roll.yaw.squash.lean.twist.sway.headP.headY.headR.aLp.aLa.aLe.aLt.aRp.aRa.aRe.aRt.gripL.gripR.lLp.lLk.lLa.lRp.lRk.lRa.ik.fLx.fLy.fLz.fLp.fRx.fRy.fRz.fRp.earB.earS.eye.brow.mouth.lookX.lookY.squint.chRx.chRy.chRz.chX.chY.chZ.tailUp.hL.hR.gLx.gLy.gLz.gRx.gRy.gRz.wristL.wristR`.split(`.`);function fp(){let e={};for(let t of dp)e[t]=0;return e.squash=1,e.eye=1,e.hipY=.5,e}function pp(e,t){for(let n of dp)e[n]=t[n];return e}function mp(e,t,n,r){for(let i of dp)e[i]=t[i]+(n[i]-t[i])*r;return e}function hp(e,t=0,n=0){e.chX=.1,e.chY=.045+t*.012,e.chZ=-.275+n*.03,e.chRx=-.95-n*.45,e.chRy=.22,e.chRz=.12,e.hL=1,e.gLx=.03,e.gLy=.05,e.gLz=.16,e.wristL=-.5,e.gripL=.9,e.aLp=2.3,e.aLa=.5,e.aLe=2.3,e.aLt=0,e.hR=0,e.gRx=-.15,e.gRy=0,e.gRz=0,e.wristR=0}function gp(e,t=0,n=0,r=.25){e.chX=t,e.chY=n,e.chZ=r,e.chRx=.25,e.chRy=.5,e.chRz=0,e.hL=1,e.hR=1,e.gLx=.17,e.gLy=-.05,e.gLz=-.03,e.gRx=-.1,e.gRy=-.06,e.gRz=.13,e.wristL=.3,e.wristR=.3,e.gripL=.5,e.gripR=.5,e.aLp=.9,e.aLa=.3,e.aLe=2,e.aLt=-.7,e.aRp=.9,e.aRa=.3,e.aRe=2,e.aRt=.7}function _p(e,t=1){e.ik=t,e.fLx=0,e.fLy=0,e.fLz=0,e.fLp=0,e.fRx=0,e.fRy=0,e.fRz=0,e.fRp=0}function vp(e,t,n,r,i=t,a=n,o=r){e.ik=0,e.lLp=t,e.lLk=n,e.lLa=r,e.lRp=i,e.lRk=a,e.lRa=o}function yp(e,t,n){e=(e%1+1)%1;let r=.36;if(e<r){let n=e/r;return[t*(.5-n),0,.12+.86*n**2.4]}let i=(e-r)/.64;return[t*(-.5+Ju(i)+.07*Math.sin(Math.PI*i)*i),n*Math.sin(Math.PI*i**.78)**1.1,i<.16?Y(.98,1.3,Ju(i/.16)):i<.76?Y(1.3,-.28,Ju((i-.16)/.6)):Y(-.28,.12,Ju((i-.76)/.24))]}var bp={run(e,t,n=1){let r=Math.cos(t),i=Math.sin(t),a=t/qu,o=yp(a,.7*n,.21),s=yp(a+.5,.7*n,.21);e.ik=1,e.fLx=-.03,e.fLz=o[0]+.02,e.fLy=o[1],e.fLp=o[2],e.fRx=.03,e.fRz=s[0]+.02,e.fRy=s[1],e.fRp=s[2],e.hipY=.452-.04*Math.cos(2*(t-1.13))*n,e.hipZ=.02,e.pitch=0,e.roll=0,e.yaw=0,e.squash=1+.03*Math.cos(2*(t-1.13)+.9),e.lean=.6,e.twist=.5*r*n,e.sway=.1*i*n,e.headP=-.6+.045*Math.cos(2*t+.4),e.headY=-.42*r*n,e.headR=-.04*i,hp(e,Math.cos(2*t+.6)),e.aRp=.2+1*r*n,e.aRa=.22,e.aRe=1.45-.35*r,e.aRt=.15,e.gripR=.45,e.earB=.6+.07*Math.cos(2*t+1),e.earS=.08,e.eye=1.14,e.brow=-.12,e.mouth=.1+.07*Math.cos(2*t),e.lookX=0,e.lookY=.05,e.squint=0,e.tailUp=.38},air(e,t,n){let r=J(n),i=J(-n),a=1-Math.abs(n);e.hipY=.5,e.hipZ=0,e.pitch=-.26*r+.28*i,e.roll=0,e.yaw=0,e.squash=1+.18*r-.02*a+.07*i,e.lean=.3+.15*a,e.twist=0,e.sway=0,e.headP=-.3-.2*i,e.headY=0,e.headR=0,hp(e,0),e.chY+=.05*a+.03*i,e.chZ-=.03*a,e.aRp=.6+1.9*r+2.3*a+1.2*i,e.aRa=.5+.3*a,e.aRe=.7-.3*a,e.aRt=0,e.gripR=.1,vp(e,.1*r+1.5*a+.95*i,.35*r+2.1*a+.9*i,-.9*r+.2*a+.1*i,-.45*r+1.2*a+.7*i,.5*r+2.3*a+.7*i,-.9*r+.2*a+.1*i),e.earB=.2+.7*r-.45*i,e.earS=.1+.25*i,e.eye=1.2,e.brow=-.15,e.mouth=.6,e.lookX=0,e.lookY=.1-.4*i,e.squint=0,e.tailUp=.2+.6*i},slide(e,t){let n=Qu.outCubic(J(t/.22))*(1-Ju((t-.8)/.2));e.hipY=Y(.45,.2,n),e.hipZ=.08*n,e.pitch=1.3*n,e.roll=0,e.yaw=0,e.squash=1-.08*n,e.lean=Y(.6,.1,n),e.twist=0,e.sway=0,e.headP=Y(-.5,-1.2,n),e.headY=0,e.headR=0,hp(e,0,n),e.aRp=Y(.3,2.85,n),e.aRa=.25,e.aRe=Y(1.4,.2,n),e.aRt=0,e.gripR=.2,vp(e,Y(.7,.12,n),Y(1.2,.25,n),Y(.4,-1,n),Y(.5,-.05,n),Y(1.2,.45,n),Y(.4,-1,n)),e.ik=1-J(n*4),e.fLx=0,e.fLy=0,e.fLz=0,e.fLp=0,e.fRx=0,e.fRy=0,e.fRz=0,e.fRp=0,e.earB=Y(.6,1.1,n),e.earS=.2*n,e.eye=.9,e.brow=.45,e.mouth=.15,e.lookX=0,e.lookY=.25*n,e.squint=.4*n,e.tailUp=.9*n},idle(e,t){let n=Math.sin(t*2.2),r=Math.sin(t*.7);_p(e),e.hipY=.5+.006*n,e.hipZ=0,e.pitch=0,e.roll=0,e.yaw=0,e.squash=1+.012*n,e.lean=.16+.015*n,e.twist=.06*r,e.sway=.1*r;let i=Ju(Math.sin(t*.9+1)*3-1.8);e.headP=-.05+.035*Math.sin(t*11)*i-.1*i,e.headY=.28*Math.sin(t*.8)*(1-i),e.headR=.05*Math.sin(t*.55),hp(e,0),e.aRp=.1+.03*n,e.aRa=.3,e.aRe=.5,e.aRt=.55,e.gripR=.45,e.earB=.08+.04*n,e.earS=0,e.eye=1,e.brow=0,e.mouth=0,e.lookX=.3*Math.sin(t*.8),e.lookY=0,e.squint=0,e.tailUp=.12},freeze(e,t){let n=Math.sin(t*55)*.01;_p(e),e.fLz=.02,e.fRz=-.03,e.fLp=.25,e.fRp=.25,e.hipY=.545,e.hipZ=-.02,e.pitch=-.06,e.roll=n,e.yaw=0,e.squash=1.06,e.lean=-.05,e.twist=0,e.sway=0,e.headP=-.1,e.headY=0,e.headR=0,gp(e),e.earB=-.25,e.earS=.2,e.eye=1.5,e.brow=-.55,e.mouth=.45,e.lookX=0,e.lookY=.3,e.squint=0,e.tailUp=1.2},reach(e,t,n=1){bp.idle(e,t),e.lean=.16+.4*n,e.headP=-.05-.3*n,e.headY=0,e.hipY=.5-.02*n,e.fLp=.3*n,e.fRp=.3*n,e.hL=0,e.hR=0,e.aRp=Y(.2,1.55,n),e.aRe=Y(.75,.3,n),e.aLp=Y(.25,1.45,n),e.aLe=Y(.8,.35,n),e.aLa=.2,e.aLt=0,e.aRa=.2,e.gripL=.1,e.gripR=.1,e.eye=1.15,e.brow=-.2,e.mouth=.3*n,e.earB=-.05,e.lookY=-.1},tumble(e,t){e.hipY=.5,e.hipZ=0,e.pitch=0,e.roll=0,e.yaw=0,e.squash=1,e.lean=.1,e.twist=.3*Math.sin(t*9),e.sway=0,e.headP=.2*Math.sin(t*11),e.headY=.4*Math.sin(t*7),e.headR=0,gp(e,0,.02,.24),e.chRz=.2*Math.sin(t*10),vp(e,.7+.6*Math.sin(t*14),1.1,.2,.7+.6*Math.cos(t*13),1.1,.2),e.earB=.3*Math.sin(t*10),e.earS=.3,e.eye=1.45,e.brow=-.5,e.mouth=.9,e.lookX=Math.sin(t*9)*.5,e.lookY=Math.cos(t*8)*.5,e.squint=0,e.tailUp=.5},dazed(e,t){e.hipY=.19,e.hipZ=0,e.pitch=-.22,e.roll=.08*Math.sin(t*3),e.yaw=0,e.squash=.96,e.lean=-.1,e.twist=0,e.sway=.06*Math.sin(t*3),e.headP=.15,e.headY=.3*Math.sin(t*3),e.headR=.25*Math.cos(t*3),gp(e,.02,-.06,.24),e.hR=0,e.aRp=.2,e.aRa=.5,e.aRe=.3,e.aRt=0,e.gripR=.2,vp(e,1.5,.3,-.5),e.earB=.5,e.earS=.5,e.eye=.55,e.brow=-.3,e.mouth=.4,e.lookX=Math.sin(t*6),e.lookY=Math.cos(t*6),e.squint=0,e.tailUp=0},hero(e,t){e.hipY=.5,e.hipZ=0,e.pitch=.5,e.roll=0,e.yaw=0,e.squash=1.1,e.lean=.1,e.twist=.2,e.sway=0,e.headP=-.6,e.headY=0,e.headR=0,hp(e,0),e.aRp=2.6,e.aRa=.35,e.aRe=.25,e.aRt=0,e.gripR=1,vp(e,1.45,2,.1,-.75,.5,-.9),e.earB=.9,e.earS=.1,e.eye=1.1,e.brow=.5,e.mouth=.8,e.lookX=0,e.lookY=0,e.squint=.2,e.tailUp=.6}},xp=class{constructor(e,{tier:t=`high`}={}){let n=this.root=new Sn;n.name=`mouse`,this.size=1.2,n.scale.setScalar(this.size),this.pivot=new Sn,n.add(this.pivot);let r=(e,t=0,n=0,r=0)=>{let i=new Sn;return i.position.set(t,n,r),e.add(i),i},i=(e,t,n=Hd)=>{let r=new tf;t(r);let i=r.mesh(n);return e.add(i),i},a=e.get(`mouse`),o=a.bones(),s=this.B=o.byName,c=this.X=a.meta.extra,l=c.HS;this.pivot.add(o.roots[0]),this.pivot.updateMatrixWorld(!0),this.skeleton=new fi(o.list);let u=new qt().copy(this.pivot.matrixWorld).invert(),d=e=>new G().setFromMatrixPosition(e.matrixWorld).applyMatrix4(u);this.HIP=s.hips.position.clone(),this.leg={a:s.kneeL.position.length(),b:s.ankleL.position.length(),toeY:-s.toeL.position.y,foot:s.toeL.position.z,joint:s.hipL.position.clone(),home:d(s.toeL)},this.arm={a:s.elL.position.length(),b:s.handL.position.length()},this.comb={value:new G(0,-.2,0)};let f=e=>{let t=e.attributes.aMisc,n=e.index.array,r=[];for(let e=0;e<n.length;e+=3)(t.getZ(n[e])>.004||t.getZ(n[e+1])>.004||t.getZ(n[e+2])>.004)&&r.push(n[e],n[e+1],n[e+2]);let i=new Tr;for(let[t,n]of Object.entries(e.attributes))i.setAttribute(t,n);return i.setIndex(r),i.boundingSphere=e.boundingSphere,i.boundingBox=e.boundingBox,i},p=(e,t,n,r)=>{let i=e.geometry(),a=f(i),o=new Sn;for(let e=0;e<=t;e++){let s=ap({fur:{shell:e/t,len:n,density:r,lean:1,comb:this.comb}}),c=new si(e===0?i:a,s);c.bind(this.skeleton,new qt),c.frustumCulled=!1,c.castShadow=e===0,c.receiveShadow=!0,c.renderOrder=e,o.add(c)}return this.pivot.add(o),o},m=t===`low`;this.lodHi=p(a,m?6:t===`med`?10:14,.05,150),this.lodLo=p(e.get(`mouse.lo`),m?4:t===`med`?6:7,.054,120),this.setDetail(!1),this.eyes=[];for(let e of c.eyes){let t=cp({iris:5913110,iris2:0xa8742a,irisR:.78,pupil:.42,sclera:0xe9e2d8,veins:.35}),n=new Yr(sp(),t);n.position.fromArray(e.pos),n.rotation.set(e.rot[0],e.rot[1],0),n.scale.setScalar(e.r),s.head.add(n),this.eyes.push({mat:t,s:e.s})}i(s.head,e=>{for(let t of[1,-1])e.add(X.rbox(.0105*l,.024*l,.009*l,.0035,2),{pos:[c.teeth.upper[0]+t*.007*l,c.teeth.upper[1],c.teeth.upper[2]],rot:[.2,0,0],color:0xf0e2b4,color2:0xfff6e2,rough:.22})}),i(s.jaw,e=>{for(let t of[1,-1])e.add(X.rbox(.01*l,.024*l,.009*l,.003,2),{pos:[c.teeth.lower[0]+t*.0058*l,c.teeth.lower[1],c.teeth.lower[2]],rot:[-.25,0,0],color:0xf0e2b4,rough:.22})}),this.whiskers=[];for(let e of c.whiskers){let t=e.s,n=r(s.head,e.pos[0],e.pos[1],e.pos[2]);i(n,e=>{for(let n=0;n<8;n++){let r=n%4,i=Math.floor(n/4),a=(r-1.5)*.24,o=(.3+(r===1||r===2?.09:0)-i*.07)*l;e.push([0,(r-1.5)*.013*l,-i*.035*l],[0,t*(-.3-i*.2),Math.PI/2*t*-1+t*a],1),e.add(X.cyl(6e-4,.0024,o,4),{pos:[0,o/2,0],color:0xece8ee,rough:.35}),e.pop()}}),this.whiskers.push(n)}for(let e of c.brows)i(s[`brow`+(e.s>0?`L`:`R`)],t=>{let n=s[`brow`+(e.s>0?`L`:`R`)].position;for(let r=0;r<2;r++){let i=(.085-r*.02)*l;t.push([e.pos[0]-n.x,e.pos[1]-n.y,e.pos[2]-n.z],[-.95-r*.3,0,e.s*(-.75-r*.3)],1),t.add(X.cyl(5e-4,.0018,i,4),{pos:[0,i/2,0],color:0xece8ee,rough:.35}),t.pop()}});this.cheese=r(s.chest);let h=e.get(`cheese`).geometry();h.deleteAttribute(`skinIndex`),h.deleteAttribute(`skinWeight`);let g=new Yr(h,ap({}));g.scale.setScalar(.5),g.position.set(0,-.1,0),g.castShadow=!0,this.cheese.add(g),this.cheeseGeo=e.get(`cheese.lo`).geometry(),this.cheeseGeo.deleteAttribute(`skinIndex`),this.cheeseGeo.deleteAttribute(`skinWeight`),this.tailN=24,this.tailSides=10,this.tailLen=1.75,this.tailP=[];for(let e=0;e<this.tailN;e++)this.tailP.push(new G);let _=new Tr,v=this.tailN*this.tailSides+1;_.setAttribute(`position`,new ur(new Float32Array(v*3),3).setUsage(Ze)),_.setAttribute(`normal`,new ur(new Float32Array(v*3),3).setUsage(Ze));let y=new Float32Array(v*3),b=new Float32Array(v*3),x=new Uint8Array(v*4),S=new K,C=new K(9407116);for(let e=0;e<v;e++){let t=Math.floor(e/this.tailSides),n=t/(this.tailN-1);S.set(up).multiplyScalar(.9+t%2*.1).lerp(C,.55*(1-Ju(n/.16))),y[e*3]=S.r,y[e*3+1]=S.g,y[e*3+2]=S.b,b[e*3]=.5,x[e*4]=255,x[e*4+1]=90,x[e*4+3]=255}_.setAttribute(`color`,new ur(y,3)),_.setAttribute(`aPbr`,new ur(b,3)),_.setAttribute(`aMisc`,new ur(x,4,!0));let w=[];for(let e=0;e<this.tailN-1;e++)for(let t=0;t<this.tailSides;t++){let n=e*this.tailSides+t,r=e*this.tailSides+(t+1)%this.tailSides,i=n+this.tailSides,a=r+this.tailSides;w.push(n,i,r,r,i,a)}let T=(this.tailN-1)*this.tailSides;for(let e=0;e<this.tailSides;e++)w.push(T+e,v-1,T+(e+1)%this.tailSides);_.setIndex(w),this.tail=new Yr(_,ap({detail:.5,detailScale:90})),this.tail.frustumCulled=!1,this.tail.castShadow=!0,this.tailReady=!1,this.pose=fp(),this.from=fp(),this.target=fp(),bp.idle(this.pose,0),pp(this.from,this.pose),this.blend=0,this.blendDur=.12,this.state=`idle`,this.time=0,this.phase=0,this.sq=new nd(260,15,0),this.earSp=[new nd(90,9,0),new nd(90,9,0)],this.earSide=new nd(110,10,0),this.scarf=[new nd(60,7,0),new nd(52,6,0)],this.scarfSide=new nd(50,6,0),this.whisk=new nd(180,9,0),this.bank=new nd(150,17,0),this.nod=new nd(120,11,0),this.chSp=new nd(150,9,0),this.combV=new G,this.blinkT=2,this.blink=0,this.dartT=1,this.dart=new W,this.dartTo=new W,this.lastPos=new G,this.vel=new G,this.first=!0,this.override=null,this.cheeseVisible=!0,this.squashExtra=1,this.apply(0,{})}addTo(e){e.add(this.root),e.add(this.tail)}setDetail(e){this.detail=e,this.lodHi.visible=e,this.lodLo.visible=!e}setState(e,t=.11){e!==this.state&&(pp(this.from,this.pose),this.blend=1,this.blendDur=Math.max(.001,t),this.state=e,this.stateTime=0)}land(e=1){this.sq.kick(-3.2*e),this.nod.kick(4.5*e),this.chSp.kick(-.9*e)}bump(e=1){this.sq.kick(2*e),this.whisk.kick(8*e)}update(e,t={}){this.time+=e,this.stateTime=(this.stateTime||0)+e;let n=bp,r=this.target,i=this.state;i===`run`?(this.phase+=e*(t.runRate??20),n.run(r,this.phase,t.intensity??1)):i===`air`?n.air(r,t.u??0,t.vy??0):i===`slide`?n.slide(r,t.u??0):i===`freeze`?n.freeze(r,this.time):i===`reach`?n.reach(r,this.time,t.k??1):i===`tumble`?n.tumble(r,this.time):i===`dazed`?n.dazed(r,this.time):i===`hero`?n.hero(r,this.time):n.idle(r,this.time),this.override&&this.override(r,e,this.time),this.blend>0?(this.blend=Math.max(0,this.blend-e/this.blendDur),mp(this.pose,r,this.from,Ju(this.blend))):pp(this.pose,r),this.apply(e,t)}apply(e,t={}){let n=this.pose,r=t.lateral||0,i=this.B;if(this.restPose){this.updateFace(e,n),this.root.updateMatrixWorld(!0),this.updateTail(e,n,0);return}this.root.updateMatrixWorld(!0);let a=wp.setFromMatrixPosition(this.root.matrixWorld);this.first&&(this.lastPos.copy(a),this.first=!1),e>1e-5&&this.vel.copy(a).sub(this.lastPos).divideScalar(e),this.lastPos.copy(a);let o=J(this.vel.y/14,-1.5,1.5);this.sq.target=0,this.sq.step(e),this.nod.target=0,this.nod.step(e),this.bank.target=J(r*.055,-.5,.5),this.bank.step(e);let s=J(n.squash*(1+this.sq.x)*this.squashExtra,.05,1.8),c=1/Math.sqrt(Math.max(.2,s));this.pivot.scale.set(c,s,c),this.pivot.rotation.set(n.pitch,n.yaw+this.bank.x*.5,n.roll-this.bank.x,`YXZ`),i.hips.position.set(this.HIP.x,this.HIP.y*(n.hipY/.5),this.HIP.z+n.hipZ*1.2),i.hips.rotation.set(n.lean*.12,n.twist*-.25,n.sway*-.3,`YXZ`),i.spine.rotation.set(n.lean*.38,n.twist*.45,n.sway*.6,`YXZ`),i.chest.rotation.set(n.lean*.5,n.twist*.8,n.sway*.7,`YXZ`);let l=J(this.nod.x,-.5,.5);i.neck.rotation.set(n.headP*.4+l*.4,n.headY*.4,n.headR*.4+this.bank.x*.2,`YXZ`),i.head.rotation.set(n.headP*.6+l*.6,n.headY*.6,n.headR*.6+this.bank.x*.3,`YXZ`),i.jaw.rotation.x=n.mouth*.5,this.chSp.target=0,this.chSp.step(e),!this.cheeseVisible&&n.hL>.5&&n.hR<.5&&(n.aLp=n.aRp,n.aLa=n.aRa,n.aLe=n.aRe,n.aLt=-n.aRt,n.gripL=n.gripR),this.cheese.visible=this.cheeseVisible,this.cheese.position.set(n.chX,n.chY+J(this.chSp.x,-.03,.08),n.chZ),this.cheese.rotation.set(n.chRx+this.chSp.x*1.5,n.chRy,n.chRz,`YXZ`),this.cheese.updateMatrix();for(let[e,t]of Cp){let r=t>0,a=r?n.aLp:n.aRp,o=r?n.aLa:n.aRa,s=r?n.aLe:n.aRe,c=r?n.aLt:n.aRt,l=r?n.gripL:n.gripR,u=i[`sh`+e];u.rotation.order=`YZX`,u.rotation.set(-a,c,t*o),i[`el`+e].rotation.set(-s,0,0),i[`hand`+e].rotation.set(-.2+(r?n.wristL:n.wristR),0,0),i[`grip`+e].rotation.set(-.15-l*1.35,0,0),this.solveArm(e,t,n),Sp(i[`shH`+e],u),Sp(i[`elH`+e],i[`el`+e]),this.solveLeg(e,t,n)}this.earSide.target=J(r*.03,-.4,.4),this.earSide.step(e);for(let t=0;t<2;t++){let r=t===0?1:-1,a=this.earSp[t],s=i[t===0?`earL`:`earR`];a.target=J(-o*.5,-.5,.7),a.step(e);let c=Math.max(0,Math.sin(this.time*1.7+t*2.1)-.96)*6;Ip.set(-(n.earB+a.x)*.8-c*.3,0,r*-n.earS*.8+this.earSide.x*.7+r*c*.25),Pp.setFromEuler(Ip),s.quaternion.copy(s.userData.rest).multiply(Pp)}let u=Math.hypot(this.vel.x,this.vel.z);this.scarfSide.target=J(r*.06,-.8,.8),this.scarfSide.step(e);for(let t=0;t<2;t++){let r=this.scarf[t],a=t===0?`L`:`R`,s=td(this.time*(7+t*2)+t*10)*Math.min(1,u/10);r.target=J(u/16,0,1)-1.15+s*.45-o*.4,r.step(e),i[`scarf`+a].rotation.set(r.x-n.lean*.7,(t?-.3:.3)+this.scarfSide.x,0,`YXZ`),i[`scarf`+a+`1`].rotation.set(r.v*.03+s*.4,this.scarfSide.x*.6,0,`YXZ`)}Tp.copy(this.vel).applyQuaternion(Np.setFromRotationMatrix(this.root.matrixWorld).invert()).multiplyScalar(-.018),Tp.x=J(Tp.x,-.4,.4),Tp.y=J(Tp.y,-.4,.4),Tp.z=J(Tp.z,-.4,.4),this.combV.lerp(Tp,1-Math.exp(-10*e)),this.comb.value.set(this.combV.x,-.18+this.combV.y,this.combV.z),this.updateFace(e,n),this.whisk.target=0,this.whisk.step(e);let d=Math.sin(this.time*31)*.035*(.4+.6*Ju(Math.sin(this.time*.9+1)*3-1.8));for(let e=0;e<2;e++)this.whiskers[e].rotation.set(0,(e?1:-1)*(this.whisk.x*.3+d)-(e?-1:1)*J(u/30,0,.5),0);this.updateTail(e,n,u)}solveArm(e,t,n){let r=this.B,i=t>0,a=i?n.hL:n.hR;if(a<.001||!this.cheeseVisible)return;let o=r[`sh`+e],s=r[`el`+e],c=this.arm.a,l=this.arm.b,u=Ep.set(i?n.gLx:n.gRx,i?n.gLy:n.gRy,i?n.gLz:n.gRz).applyMatrix4(this.cheese.matrix).sub(o.position),d=u.length(),f=J(d,Math.abs(c-l)+.01,c+l-.004);u.multiplyScalar(f/(d||1)),d=f;let p=Dp.copy(u).normalize(),m=Op.set(+t,-.45,.25);m.addScaledVector(p,-m.dot(p)).normalize();let h=Math.acos(J((c*c+d*d-l*l)/(2*c*d),-1,1)),g=kp.copy(p).multiplyScalar(Math.cos(h)).addScaledVector(m,Math.sin(h));Np.setFromUnitVectors(Lp,g);let _=Ap.copy(u).addScaledVector(g,-c).normalize().applyQuaternion(Pp.copy(Np).invert());Fp.setFromUnitVectors(Lp,_),o.quaternion.slerp(Np,a),s.quaternion.slerp(Fp,a)}solveLeg(e,t,n){let r=this.B,i=t>0,a=this.leg,o=i?n.lLp:n.lRp,s=i?n.lLk:n.lRk,c=i?n.lLa:n.lRa,l=t*.1,u=0;if(n.ik>.001){let e=i?n.fLx:n.fRx,d=i?n.fLy:n.fRy,f=i?n.fLz:n.fRz,p=i?n.fLp:n.fRp,m=Math.cos(p),h=Math.sin(p),g=-a.toeY*m-a.foot*h,_=-a.toeY*h+a.foot*m;Np.copy(r.hips.quaternion).invert(),Ep.set(t*Math.abs(a.home.x)+e,a.home.y+d-g,a.home.z+f-_),Ep.sub(r.hips.position).applyQuaternion(Np),Ep.x-=t*Math.abs(a.joint.x),Ep.y-=a.joint.y,Ep.z-=a.joint.z;let v=a.a,y=a.b,b=J(Ep.length(),Math.abs(v-y)+.01,v+y-.004),x=Ep.x/(Ep.length()||1),S=Ep.y/(Ep.length()||1),C=Ep.z/(Ep.length()||1),w=Math.acos(J((v*v+b*b-y*y)/(2*v*b),-1,1)),T=Math.atan2(C,-S)+w,E=Math.PI-Math.acos(J((v*v+y*y-b*b)/(2*v*y),-1,1)),D=Math.asin(J(x,-1,1)),O=-(p-r.hips.rotation.x+T-E),k=n.ik;o=Y(o,T,k),s=Y(s,E,k),c=Y(c,O,k),l=Y(l,D,k),u=-Math.max(0,p)*J(1-d/.04)*k}let d=r[`hip`+e],f=r[`knee`+e];d.rotation.set(-o,t*.16,l),f.rotation.x=s,r[`ankle`+e].rotation.x=-c,r[`toe`+e].rotation.x=u,Sp(r[`hipH`+e],d),Sp(r[`kneeH`+e],f)}updateFace(e,t){let n=this.B;this.blinkT-=e,this.blinkT<0&&(this.blinkT=1.4+Math.random()*3.4,this.blink=t.eye>1.3?0:1),this.blink>0&&(this.blink=Math.max(0,this.blink-e*7.5));let r=this.blink,i=Ju(r>.62?(1-r)/.38:r/.62);this.dartT-=e,this.dartT<0&&(this.dartT=.25+Math.random()*1.1,this.dartTo.set((Math.random()-.5)*.16,(Math.random()-.5)*.1)),this.dart.lerp(this.dartTo,1-Math.exp(-38*e));let a=J(t.eye*(1-i),0,1.6),o=t.lookX+this.dart.x,s=t.lookY+this.dart.y;for(let e=0;e<2;e++){let r=e===0?1:-1,i=this.eyes[e],c=e===0?`L`:`R`,l=Y(.52,-.42,J(a))-Math.max(0,a-1)*.75+Math.max(0,t.brow)*.16-s*.18*J(a),u=Y(-.22,0,J(a))+Math.max(0,a-1)*.25-t.squint*.28,d=n[`lidU`+c],f=n[`lidD`+c];d.quaternion.copy(d.userData.rest).multiply(Pp.setFromEuler(Ip.set(l,0,r*Math.max(0,t.brow)*-.2))),f.quaternion.copy(f.userData.rest).multiply(Pp.setFromEuler(Ip.set(u,0,0))),lp(i.mat,-r*.34+o*.5,s*.45+.04,.2-l);let p=n[`brow`+c];p.position.copy(p.userData.restPos),p.position.y+=Math.max(0,a-1)*.045-Math.max(0,t.brow)*.02+Math.max(0,-t.brow)*.028,p.rotation.set(Math.max(0,t.brow)*.15,0,r*t.brow*.5)}}updateTail(e,t,n){let r=this.tailN,i=this.tailLen*this.size/(r-1),a=this.X.tail;this.B.tail.updateWorldMatrix(!0,!1);let o=wp.fromArray(a.pos).applyMatrix4(this.B.tail.matrixWorld),s=Np.setFromRotationMatrix(this.root.matrixWorld),c=Mp.set(0,-1,0).transformDirection(this.B.tail.matrixWorld),l=Tp.set(0,0,-1).applyQuaternion(s),u=Ep.set(0,1,0),d=Dp.set(1,0,0).applyQuaternion(s),f=this.tailP;if(!this.tailReady){for(let e=0;e<r;e++)f[e].copy(o).addScaledVector(c,e*i);this.tailReady=!0}f[0].copy(o),f[1].copy(o).addScaledVector(c,i);let p=Math.min(1,n/9),m=this.groundY??-1e9,h=this.tailLen*this.size;for(let n=2;n<r;n++){let s=n/(r-1),g=1-Ju(s/.3),_=(t.tailUp*(.2+s*1.1)+.1*Math.sin(s*3.1)-.1*(1-s))*h*s,v=Math.sin(this.time*13-s*5.5)*.11*s*p+Math.sin(this.time*2.1-s*3.2)*.13*s*(1-p);Op.copy(o).addScaledVector(l,n*i*(1-.35*t.tailUp*s)).addScaledVector(u,_).addScaledVector(d,v*h),kp.copy(o).addScaledVector(c,n*i),Op.lerp(kp,g);let y=Y(36,7,s**.7);f[n].lerp(Op,1-Math.exp(-y*e));let b=Y(a.r,.008,s**.8)*this.size;f[n].y<m+b&&(f[n].y=m+b)}for(let e=0;e<2;e++)for(let e=2;e<r;e++){Op.copy(f[e]).sub(f[e-1]);let t=Op.length()||1e-4;f[e].copy(f[e-1]).addScaledVector(Op,i/t)}let g=this.tail.geometry.attributes.position,_=this.tail.geometry.attributes.normal,v=this.tailSides,y=kp.copy(u);for(let e=0;e<r;e++){let t=Op.copy(f[Math.min(r-1,e+1)]).sub(f[Math.max(0,e-1)]).normalize(),n=Ap.crossVectors(y,t).normalize(),i=jp.crossVectors(t,n).normalize();y=kp.copy(i);let o=e/(r-1),s=Y(a.r*1.02,.008,o**.8)*this.size;for(let t=0;t<v;t++){let r=t/v*qu,a=Math.cos(r),o=Math.sin(r),c=e*v+t,l=n.x*a+i.x*o,u=n.y*a+i.y*o,d=n.z*a+i.z*o;g.setXYZ(c,f[e].x+l*s,f[e].y+u*s,f[e].z+d*s),_.setXYZ(c,l,u,d)}}let b=r*v,x=f[r-1],S=Op.copy(f[r-1]).sub(f[r-2]).normalize();g.setXYZ(b,x.x+S.x*.02,x.y+S.y*.02,x.z+S.z*.02),_.setXYZ(b,S.x,S.y,S.z),g.needsUpdate=!0,_.needsUpdate=!0}resetTail(){this.tailReady=!1,this.first=!0}};function Sp(e,t){e.quaternion.copy(e.userData.rest).slerp(t.quaternion,.5)}var Cp=[[`L`,1],[`R`,-1]],wp=new G,Tp=new G,Ep=new G,Dp=new G,Op=new G,kp=new G,Ap=new G,jp=new G,Mp=new G,Np=new Ct,Pp=new Ct,Fp=new Ct,Ip=new rn,Lp=new G(0,-1,0),Rp=(navigator.language||``).toLowerCase().startsWith(`he`),zp={tap:Rp?`געו כדי לשחק`:`TAP TO PLAY`,sub:Rp?`הבריחה הגדולה מהמטבח`:`THE GREAT KITCHEN ESCAPE`,swipe:Rp?`החליקו כדי להתחמק`:`SWIPE TO DODGE`,again:Rp?`שוב!`:`AGAIN!`,share:Rp?`שיתוף`:`SHARE`,cont:Rp?`המשך יבוא…`:`TO BE CONTINUED…`,escaped:Rp?`ברחת!`:`ESCAPED!`,cheese:Rp?`גבינות`:`CHEESE`,squashed:Rp?`נמעכת`:`SPLATS`,time:Rp?`זמן`:`TIME`,close:Rp?`!כמעט`:`CLOSE!`,perfect:Rp?`!מושלם`:`PERFECT!`,shareText:(e,t)=>Rp?`ברחתי מהמטבח עם ${e} גבינות${t?` ונמעכתי רק ${t} פעמים`:` בלי להימעך אפילו פעם אחת`}. נראה אותך 🐭🧀`:`I escaped the kitchen with ${e} cheese${t?` and got splatted only ${t} times`:` without a single splat`}. Beat that 🐭🧀`,copied:Rp?`הקישור הועתק`:`Link copied`,rotate:Rp?`סובבו את הטלפון לאורך`:`Rotate your phone upright`},Bp=(e,t,n)=>{let r=document.createElement(e);return t&&(r.className=t),n!==void 0&&(r.innerHTML=n),r},Vp=class{constructor(e){this.root=e,e.dir=`ltr`,Rp&&e.classList.add(`he`),this.barT=Bp(`div`,`bar top`),this.barB=Bp(`div`,`bar bot`),this.hud=Bp(`div`,`hud`,`<div class="cheese"><i></i><b>0</b></div>`),this.cheeseNum=this.hud.querySelector(`b`),this.cheeseBox=this.hud.querySelector(`.cheese`),this.bubbles=Bp(`div`,`bubbles`),this.hint=Bp(`div`,`hint`),this.toastEl=Bp(`div`,`toast`),this.title=Bp(`div`,`title`,`<div class="logo"><span>TOPO!</span><em>${zp.sub}</em></div><div class="tap">${zp.tap}</div>`),this.results=Bp(`div`,`results`),this.fade=Bp(`div`,`fade`),e.append(this.barT,this.barB,this.hud,this.bubbles,this.hint,this.toastEl,this.title,this.results,this.fade),this.live=[],this.hintKey=null}setCheese(e,t=!0){this.cheeseNum.textContent=e,t&&(this.cheeseBox.classList.remove(`pop`),this.cheeseBox.offsetWidth,this.cheeseBox.classList.add(`pop`))}showHud(e){this.hud.classList.toggle(`on`,e)}letterbox(e){this.barT.classList.toggle(`on`,e),this.barB.classList.toggle(`on`,e)}showTitle(e){this.title.classList.toggle(`on`,e)}setFade(e){this.fade.style.opacity=e}showHint(e){let t=e.join();t!==this.hintKey&&(this.hintKey=t,this.hint.innerHTML=e.map(e=>`<div class="arrow ${e}"><svg viewBox="0 0 100 100"><path d="M50 8 L88 52 H66 V92 H34 V52 H12 Z"/></svg></div>`).join(``),this.hint.classList.add(`on`))}hideHint(){this.hintKey!==null&&(this.hintKey=null,this.hint.classList.remove(`on`))}bubble(e,t,n,{life:r=1.3,size:i=1,kind:a=`shout`,tilt:o=null}={}){let s=Bp(`div`,`bubble ${a}`,`<span>${e}</span>`);s.style.left=t*100+`%`,s.style.top=n*100+`%`,s.style.setProperty(`--s`,i),s.style.setProperty(`--r`,(o??Math.random()*14-7)+`deg`),this.bubbles.append(s);let c={el:s,life:r,t:0};return this.live.push(c),c}toast(e,t=``){this.toastEl.className=`toast `+t,this.toastEl.textContent=e,this.toastEl.offsetWidth,this.toastEl.classList.add(`on`)}clearBubbles(){for(let e of this.live)e.el.remove();this.live=[]}update(e){for(let t=this.live.length-1;t>=0;t--){let n=this.live[t];n.t+=e,n.t>n.life&&!n.out&&(n.out=!0,n.el.classList.add(`out`)),n.t>n.life+.25&&(n.el.remove(),this.live.splice(t,1))}}showResults(e,t){let n=[0,1,2].map(t=>`<i class="${t<e.stars?`on`:``}" style="--d:${.35+t*.22}s">★</i>`).join(``);this.results.innerHTML=`
      <div class="card">
        <h1>${zp.escaped}</h1>
        <div class="stars">${n}</div>
        <div class="rows">
          <div><span>${zp.cheese}</span><b>${e.cheese}<small>/${e.total}</small></b></div>
          <div><span>${zp.squashed}</span><b>${e.fails}</b></div>
          <div><span>${zp.time}</span><b>${e.time.toFixed(1)}<small>s</small></b></div>
        </div>
        <div class="btns"><button class="again" data-ui>${zp.again}</button><button class="share" data-ui>${zp.share}</button></div>
        <p>${zp.cont}</p>
      </div>`,this.results.classList.add(`on`),this.results.querySelector(`.again`).onclick=()=>{this.results.classList.remove(`on`),t()},this.results.querySelector(`.share`).onclick=async()=>{let t=zp.shareText(e.cheese,e.fails),n=location.href.split(`?`)[0];try{navigator.share?await navigator.share({title:`TOPO!`,text:t,url:n}):(await navigator.clipboard.writeText(t+` `+n),this.toast(zp.copied))}catch{}}}hideResults(){this.results.classList.remove(`on`)}},Hp=e=>440*2**((e-69)/12),Up=class{constructor(){this.ctx=null,this.ready=!1,this.musicBuf=null,this.musicSrc=null,this.rate=1,this.ts=1,this.duckT=0,this.sceneName=``,this.muted=!1}unlock(){if(this.ctx){this.ctx.state===`suspended`&&this.ctx.resume();return}let e=window.AudioContext||window.webkitAudioContext;if(!e)return;let t=this.ctx=new e;this.master=t.createGain(),this.master.gain.value=.9,this.lp=t.createBiquadFilter(),this.lp.type=`lowpass`,this.lp.frequency.value=18e3;let n=t.createDynamicsCompressor();n.threshold.value=-14,n.ratio.value=5,n.attack.value=.004,n.release.value=.18,this.master.connect(this.lp),this.lp.connect(n),n.connect(t.destination),this.busM=t.createGain(),this.busM.gain.value=0,this.busM.connect(this.master),this.busS=t.createGain(),this.busS.gain.value=.9,this.busS.connect(this.master),this.busV=t.createGain(),this.busV.gain.value=.85,this.busV.connect(this.master);let r=Math.floor(t.sampleRate*.9),i=t.createBuffer(2,r,t.sampleRate);for(let e=0;e<2;e++){let t=i.getChannelData(e),n=0;for(let e=0;e<r;e++){let i=Math.random()*2-1;n+=(i-n)*.35,t[e]=n*(1-e/r)**2.6}}this.rev=t.createConvolver(),this.rev.buffer=i;let a=t.createGain();a.gain.value=.22,this.rev.connect(a),a.connect(this.master),this.busS.connect(this.rev),this.busV.connect(this.rev);let o=this.noiseBuf=t.createBuffer(1,t.sampleRate*2,t.sampleRate),s=o.getChannelData(0);for(let e=0;e<s.length;e++)s[e]=Math.random()*2-1;let c=t.createBufferSource();c.buffer=o,c.loop=!0;let l=t.createBiquadFilter();l.type=`bandpass`,l.frequency.value=5200,l.Q.value=.6,this.ambG=t.createGain(),this.ambG.gain.value=.02,c.connect(l),l.connect(this.ambG),this.ambG.connect(this.master),c.start(),this.ready=!0,this.renderMusic().then(e=>{this.musicBuf=e,this.wantMusic&&this._playMusic()}).catch(()=>{})}setPaused(e){this.ctx&&(e?this.ctx.suspend():this.ctx.resume())}toggleMute(){return this.muted=!this.muted,this.master&&(this.master.gain.value=this.muted?0:.9),this.muted}async renderMusic(){let e=.117,t=32e3,n=new(window.OfflineAudioContext||window.webkitOfflineAudioContext)(2,360064,t),r=n.createGain();r.gain.value=.9,r.connect(n.destination);let i=[[76,77,76,72,71,69],[69,72,76,81,0,76],[80,81,80,76,74,71],[72,71,69,69,0,0],[76,77,76,72,71,69],[69,72,76,81,0,84],[83,81,80,77,76,74],[72,71,69,69,0,76],[79,79,79,76,0,72],[77,77,77,74,0,71],[76,79,84,83,81,79],[80,0,76,76,77,80],[81,80,81,76,75,76],[77,76,77,74,73,74],[76,80,83,86,83,80],[81,0,69,69,0,0]],a={Am:[57,60,64],E7:[56,59,62,64],C:[55,60,64],G7:[55,59,62,65],Dm:[57,62,65]},o={Am:45,E7:40,C:48,G7:43,Dm:50},s=[`Am`,`Am`,`E7`,`Am`,`Am`,`Am`,`E7`,`Am`,`C`,`G7`,`C`,`E7`,`Am`,`Dm`,`E7`,`Am`],c=(e,t,i=.16,a=.2)=>{for(let o of[-5,6]){let s=n.createOscillator();s.type=`sawtooth`,s.frequency.value=Hp(t),s.detune.value=o;let c=n.createBiquadFilter();c.type=`lowpass`,c.Q.value=2,c.frequency.setValueAtTime(5200,e),c.frequency.exponentialRampToValueAtTime(900,e+.11);let l=n.createGain();l.gain.setValueAtTime(0,e),l.gain.linearRampToValueAtTime(i,e+.004),l.gain.exponentialRampToValueAtTime(.001,e+a),s.connect(c),c.connect(l),l.connect(r),s.start(e),s.stop(e+a+.02)}},l=(e,t,i=.05,a=.1)=>{for(let o of t)for(let t of[-8,8]){let s=n.createOscillator();s.type=`square`,s.frequency.value=Hp(o+12),s.detune.value=t;let c=n.createBiquadFilter();c.type=`lowpass`,c.frequency.value=2100;let l=n.createGain();l.gain.setValueAtTime(0,e),l.gain.linearRampToValueAtTime(i,e+.012),l.gain.setValueAtTime(i,e+a*.6),l.gain.linearRampToValueAtTime(0,e+a),s.connect(c),c.connect(l),l.connect(r),s.start(e),s.stop(e+a+.02)}},u=(e,t,i=.3)=>{let a=n.createOscillator();a.type=`triangle`,a.frequency.value=Hp(t);let o=n.createOscillator();o.type=`sine`,o.frequency.value=Hp(t-12);let s=n.createGain();s.gain.setValueAtTime(0,e),s.gain.linearRampToValueAtTime(i,e+.006),s.gain.exponentialRampToValueAtTime(.001,e+.24),a.connect(s),o.connect(s),s.connect(r),a.start(e),o.start(e),a.stop(e+.26),o.stop(e+.26)},d=t,f=n.createBuffer(1,d,t),p=f.getChannelData(0);for(let e=0;e<d;e++)p[e]=Math.random()*2-1;let m=(e,t,i)=>{let a=n.createBufferSource();a.buffer=f,a.loopStart=Math.random()*.5;let o=n.createBiquadFilter();o.type=`highpass`,o.frequency.value=6500;let s=n.createGain();s.gain.setValueAtTime(t,e),s.gain.exponentialRampToValueAtTime(.001,e+i),a.connect(o),o.connect(s),s.connect(r),a.start(e,Math.random()*.5,i+.02)};for(let t=0;t<16;t++){let n=t*6*e,r=s[t];for(let r=0;r<6;r++){let a=n+r*e,o=i[t][r];if(o){let n=r<5&&i[t][r+1]===0;c(a,o,r%3==0?.17:.13,n?.34:.19),n&&c(a+e*.5,o,.07,.15),c(a,o-12,.05,.16)}m(a,r%3==0?.11:.045,r%3==0?.07:.03),t%4==3&&r>=3&&m(a+e*.5,.04,.03)}u(n,o[r]),u(n+3*e,o[r]+7,.24),l(n+2*e,a[r]),l(n+5*e,a[r]),t>=8&&(l(n+e,a[r],.03),l(n+4*e,a[r],.03))}let h=await n.startRendering(),g=this.ctx,_=359424,v=g.createBuffer(2,_,t);for(let e=0;e<2;e++)v.copyToChannel(h.getChannelData(e).subarray(0,_),e);return v}_playMusic(e=1){if(!this.ready||!this.musicBuf)return;try{this.musicSrc?.stop()}catch{}let t=this.musicSrc=this.ctx.createBufferSource();t.buffer=this.musicBuf,t.loop=!0,t.playbackRate.value=e,this.rate=e,t.connect(this.busM),t.start(),this.busM.gain.cancelScheduledValues(this.ctx.currentTime),this.busM.gain.setTargetAtTime(.5,this.ctx.currentTime,.08)}startMusic(){this.wantMusic=!0}scene(e){if(!this.ready){this.sceneName=e;return}let t=this.ctx.currentTime;if(this.sceneName=e,e===`intro`){this.busM.gain.setTargetAtTime(0,t,.05);try{this.musicSrc?.stop()}catch{}this.musicSrc=null}else e===`chase`?(this.base=1,this._playMusic(1)):e===`silence`?(this.musicSrc&&(this.musicSrc.playbackRate.cancelScheduledValues(t),this.musicSrc.playbackRate.setValueAtTime(this.rate,t),this.musicSrc.playbackRate.exponentialRampToValueAtTime(.05,t+.35),this.busM.gain.setTargetAtTime(0,t+.25,.05)),this.frozen=!0):e===`chase2`?(this.frozen=!1,this.base=1.07,this._playMusic(1.07)):e===`finale`&&(this.base=1.07)}duck(e){this.duckT=Math.max(this.duckT,e)}update(e,t){if(!this.ready)return;this.ts=t;let n=this.ctx.currentTime;if(this.wantMusic&&this.musicBuf&&!this.musicSrc&&this.sceneName!==`intro`&&this.sceneName!==`silence`&&this._playMusic(this.base||1),this.musicSrc&&!this.frozen){let e=(this.base||1)*(.55+.45*Math.min(1,t));this.rate=e,this.musicSrc.playbackRate.setTargetAtTime(e,n,.06)}this.lp.frequency.setTargetAtTime(t<.6?1500:18e3,n,.08),this.duckT>0&&(this.duckT-=e,this.frozen||this.busM.gain.setTargetAtTime(this.duckT>0?.16:.5,n,.1))}_tone(e,t,n,r,i,a,o=0,s=.004){let c=this.ctx,l=c.currentTime+o,u=c.createOscillator(),d=c.createGain(),f=.6+.4*Math.min(1,this.ts);return u.type=e,u.frequency.setValueAtTime(Math.max(20,t*f),l),n!==t&&u.frequency.exponentialRampToValueAtTime(Math.max(20,n*f),l+r),d.gain.setValueAtTime(0,l),d.gain.linearRampToValueAtTime(i,l+s),d.gain.exponentialRampToValueAtTime(8e-4,l+r),u.connect(d),d.connect(a||this.busS),u.start(l),u.stop(l+r+.03),u}_noise(e,t,n,r,i,a=1,o=0,s){let c=this.ctx,l=c.currentTime+o,u=c.createBufferSource(),d=c.createBiquadFilter(),f=c.createGain();u.buffer=this.noiseBuf,d.type=e,d.Q.value=a,d.frequency.setValueAtTime(t,l),n!==t&&d.frequency.exponentialRampToValueAtTime(n,l+r),f.gain.setValueAtTime(i,l),f.gain.exponentialRampToValueAtTime(8e-4,l+r),u.connect(d),d.connect(f),f.connect(s||this.busS),u.start(l,Math.random(),r+.03)}_metal(e,t,n){for(let[r,i,a]of[[1,1,1],[1.56,.7,.8],[2.58,.5,.6],[3.63,.35,.45],[5.27,.22,.3]])this._tone(`sine`,e*r*(.98+Math.random()*.04),e*r*.99,n*a,t*i)}sfx(e,t=1){if(this.ready)switch(e){case`jump`:this._tone(`sine`,380,900,.14,.16),this._noise(`bandpass`,900,2600,.14,.07);break;case`land`:this._tone(`sine`,150,55,.13,.3*t),this._noise(`lowpass`,500,200,.08,.16*t);break;case`swish`:this._noise(`bandpass`,700,2800,.11,.13,1.4);break;case`whoosh`:this._noise(`bandpass`,300,1500,.3,.22,1.2);break;case`throw`:this._noise(`bandpass`,3200,600,.26,.18,2);break;case`slide`:this._noise(`bandpass`,2200,900,.36,.16,.8);break;case`skid`:this._noise(`bandpass`,2800,1400,.45,.2,2.5),this._tone(`sawtooth`,900,500,.4,.03);break;case`bump`:this._tone(`triangle`,190,110,.09,.2);break;case`cheese`:{let e=[0,2,4,7,9,12,14,16],n=e[Math.floor(t)%e.length];this._tone(`sine`,1046*2**(n/12),1046*2**(n/12),.16,.13),this._tone(`triangle`,2093*2**(n/12),2093*2**(n/12),.1,.05);break}case`thunk`:this._noise(`lowpass`,1400,300,.07,.4),this._tone(`sine`,190,80,.12,.35);{let e=this._tone(`sine`,1650,1500,.5,.06),t=this.ctx.createOscillator(),n=this.ctx.createGain();t.frequency.value=38,n.gain.value=180,t.connect(n),n.connect(e.frequency),t.start(),t.stop(this.ctx.currentTime+.5)}break;case`clang`:this._metal(420,.2*t,.9),this._noise(`highpass`,2500,2500,.08,.3),this._tone(`sine`,110,50,.18,.45*t);break;case`clatter`:for(let e of[0,.07,.17,.31])this._noise(`bandpass`,700+Math.random()*400,600,.05,.4,3,e);this._tone(`sine`,120,60,.15,.3);break;case`crash`:this._noise(`lowpass`,6e3,400,.6,.45),this._tone(`sine`,100,40,.3,.5);for(let e=0;e<9;e++)this._tone(`sine`,1800+Math.random()*4200,1500,.12+Math.random()*.2,.05,null,Math.random()*.35);break;case`splat`:this._noise(`lowpass`,1e3,180,.16,.4),this._tone(`sine`,220,70,.14,.25);break;case`thud`:this._tone(`sine`,120,45,.16,.4),this._noise(`lowpass`,400,150,.08,.2);break;case`cartPass`:this._noise(`lowpass`,320,120,.5,.4);for(let e=0;e<5;e++)this._tone(`sine`,2400+Math.random()*2500,2e3,.08,.03,null,Math.random()*.4);break;case`hit`:{let e=this._tone(`sine`,950,180,.55,.18),t=this.ctx.createOscillator(),n=this.ctx.createGain();t.frequency.value=13,n.gain.value=40,t.connect(n),n.connect(e.frequency),t.start(),t.stop(this.ctx.currentTime+.6),this._tone(`triangle`,160,60,.25,.4),this._noise(`lowpass`,900,200,.12,.35);break}case`squeak`:this._tone(`sine`,2100,3300,.09,.12),this._tone(`sine`,3300,1900,.12,.1,null,.09);break;case`gulp`:this._tone(`sine`,320,170,.1,.2),this._tone(`sine`,170,280,.1,.16,null,.1);break;case`sting`:for(let e of[45,52,57,60])this._tone(`sawtooth`,Hp(e),Hp(e)*.99,.6,.07);this._noise(`lowpass`,3e3,300,.4,.2);break;case`fall`:this._tone(`sine`,1300,300,.7,.12);break;case`scurry`:for(let e=0;e<12;e++)this._noise(`bandpass`,2500,2e3,.02,.15,3,e*.07);break;case`doors`:this._tone(`sine`,130,40,.35,.6),this._noise(`lowpass`,2500,300,.35,.5),this._metal(300,.1,.5);break;case`win`:[69,73,76,81,85].forEach((e,t)=>{this._tone(`triangle`,Hp(e),Hp(e),.3,.14,null,t*.09),this._tone(`sine`,Hp(e+12),Hp(e+12),.25,.06,null,t*.09)})}}voice(e,t,n=1){if(!this.ready)return;let r=this.ctx,i={chef:118,cook:190,waiter:150,handA:98,handB:168}[e]||150,a={a:[800,1250],e:[520,1900],i:[310,2300],o:[500,900],u:[330,800]},o=t.toLowerCase().normalize(`NFD`).replace(/[^a-z!? ]/g,``),s=r.currentTime+.02,c=r.createOscillator();c.type=`sawtooth`;let l=r.createGain();l.gain.value=0;let u=r.createBiquadFilter(),d=r.createBiquadFilter();u.type=d.type=`bandpass`,u.Q.value=5,d.Q.value=7;let f=r.createGain();f.gain.value=.55*n;let p=r.createWaveShaper(),m=new Float32Array(256);for(let e=0;e<256;e++){let t=e/128-1;m[e]=Math.tanh(t*2.6)}p.curve=m,c.connect(l),l.connect(u),l.connect(d),u.connect(p),d.connect(p),p.connect(f),f.connect(this.busV);let h=r.createBufferSource();h.buffer=this.noiseBuf,h.loop=!0;let g=r.createBiquadFilter();g.type=`highpass`,g.frequency.value=2600;let _=r.createGain();_.gain.value=0,h.connect(g),g.connect(_),_.connect(f);let v=s,y=i*(1+.25*(n-1)),b=0,x=/!/.test(t)?1.25:1;for(let e=0;e<o.length;e++){let t=o[e];if(t===` `)s+=.05;else if(t!==`!`&&t!==`?`){if(a[t]){let n=.085+Math.random()*.04,r=y*x*(1+(Math.random()-.4)*.3+(b%3==0?.12:0));c.frequency.setValueAtTime(r,s),c.frequency.linearRampToValueAtTime(r*(o[e+1]===`!`||e>o.length-4?.8:1.06),s+n),u.frequency.setValueAtTime(a[t][0],s),d.frequency.setValueAtTime(a[t][1],s),l.gain.setValueAtTime(0,s),l.gain.linearRampToValueAtTime(1,s+.012),l.gain.setValueAtTime(1,s+n-.02),l.gain.linearRampToValueAtTime(0,s+n),s+=n,b++}else if(`sfzcx`.includes(t))_.gain.setValueAtTime(.5,s),_.gain.linearRampToValueAtTime(0,s+.05),s+=.045;else if(`ptkqbdg`.includes(t))_.gain.setValueAtTime(.7,s),_.gain.linearRampToValueAtTime(0,s+.018),s+=.022;else if(t===`r`){for(let e=0;e<3;e++)l.gain.setValueAtTime(.7,s+e*.018),l.gain.setValueAtTime(.1,s+e*.018+.009);s+=.05}else l.gain.setValueAtTime(.25,s),l.gain.linearRampToValueAtTime(0,s+.03),s+=.03}}c.start(v),h.start(v),c.stop(s+.05),h.stop(s+.05),this.duck(Math.min(1.2,s-v+.2))}},Wp=Uint8Array,Gp=Uint16Array,Kp=Int32Array,qp=new Wp([0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0,0,0,0]),Jp=new Wp([0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13,0,0]),Yp=new Wp([16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15]),Xp=function(e,t){for(var n=new Gp(31),r=0;r<31;++r)n[r]=t+=1<<e[r-1];for(var i=new Kp(n[30]),r=1;r<30;++r)for(var a=n[r];a<n[r+1];++a)i[a]=a-n[r]<<5|r;return{b:n,r:i}},Zp=Xp(qp,2),Qp=Zp.b,$p=Zp.r;Qp[28]=258,$p[258]=28;var em=Xp(Jp,0),tm=em.b;em.r;for(var nm=new Gp(32768),rm=0;rm<32768;++rm){var im=(rm&43690)>>1|(rm&21845)<<1;im=(im&52428)>>2|(im&13107)<<2,im=(im&61680)>>4|(im&3855)<<4,nm[rm]=((im&65280)>>8|(im&255)<<8)>>1}for(var am=(function(e,t,n){for(var r=e.length,i=0,a=new Gp(t);i<r;++i)e[i]&&++a[e[i]-1];var o=new Gp(t);for(i=1;i<t;++i)o[i]=o[i-1]+a[i-1]<<1;var s;if(n){s=new Gp(1<<t);var c=15-t;for(i=0;i<r;++i)if(e[i])for(var l=i<<4|e[i],u=t-e[i],d=o[e[i]-1]++<<u,f=d|(1<<u)-1;d<=f;++d)s[nm[d]>>c]=l}else for(s=new Gp(r),i=0;i<r;++i)e[i]&&(s[i]=nm[o[e[i]-1]++]>>15-e[i]);return s}),om=new Wp(288),rm=0;rm<144;++rm)om[rm]=8;for(var rm=144;rm<256;++rm)om[rm]=9;for(var rm=256;rm<280;++rm)om[rm]=7;for(var rm=280;rm<288;++rm)om[rm]=8;for(var sm=new Wp(32),rm=0;rm<32;++rm)sm[rm]=5;var cm=am(om,9,1),lm=am(sm,5,1),um=function(e){for(var t=e[0],n=1;n<e.length;++n)e[n]>t&&(t=e[n]);return t},dm=function(e,t,n){var r=t/8|0;return(e[r]|e[r+1]<<8)>>(t&7)&n},fm=function(e,t){var n=t/8|0;return(e[n]|e[n+1]<<8|e[n+2]<<16)>>(t&7)},pm=function(e){return(e+7)/8|0},mm=function(e,t,n){return(t==null||t<0)&&(t=0),(n==null||n>e.length)&&(n=e.length),new Wp(e.subarray(t,n))},hm=[`unexpected EOF`,`invalid block type`,`invalid length/literal`,`invalid distance`,`stream finished`,`no stream handler`,,`no callback`,`invalid UTF-8 data`,`extra field too long`,`date not in range 1980-2099`,`filename too long`,`stream finishing`,`invalid zip data`],gm=function(e,t,n){var r=Error(t||hm[e]);if(r.code=e,Error.captureStackTrace&&Error.captureStackTrace(r,gm),!n)throw r;return r},_m=function(e,t,n,r){var i=e.length,a=r?r.length:0;if(!i||t.f&&!t.l)return n||new Wp(0);var o=!n,s=o||t.i!=2,c=t.i;o&&(n=new Wp(i*3));var l=function(e){var t=n.length;if(e>t){var r=new Wp(Math.max(t*2,e));r.set(n),n=r}},u=t.f||0,d=t.p||0,f=t.b||0,p=t.l,m=t.d,h=t.m,g=t.n,_=i*8;do{if(!p){u=dm(e,d,1);var v=dm(e,d+1,3);if(d+=3,!v){var y=pm(d)+4,b=e[y-4]|e[y-3]<<8,x=y+b;if(x>i){c&&gm(0);break}s&&l(f+b),n.set(e.subarray(y,x),f),t.b=f+=b,t.p=d=x*8,t.f=u;continue}if(v==1)p=cm,m=lm,h=9,g=5;else if(v==2){var S=dm(e,d,31)+257,C=dm(e,d+10,15)+4,w=S+dm(e,d+5,31)+1;d+=14;for(var T=new Wp(w),E=new Wp(19),D=0;D<C;++D)E[Yp[D]]=dm(e,d+D*3,7);d+=C*3;for(var O=um(E),k=(1<<O)-1,A=am(E,O,1),D=0;D<w;){var ee=A[dm(e,d,k)];d+=ee&15;var y=ee>>4;if(y<16)T[D++]=y;else{var te=0,j=0;for(y==16?(j=3+dm(e,d,3),d+=2,te=T[D-1]):y==17?(j=3+dm(e,d,7),d+=3):y==18&&(j=11+dm(e,d,127),d+=7);j--;)T[D++]=te}}var ne=T.subarray(0,S),M=T.subarray(S);h=um(ne),g=um(M),p=am(ne,h,1),m=am(M,g,1)}else gm(1);if(d>_){c&&gm(0);break}}s&&l(f+131072);for(var N=(1<<h)-1,re=(1<<g)-1,ie=d;;ie=d){var te=p[fm(e,d)&N],P=te>>4;if(d+=te&15,d>_){c&&gm(0);break}if(te||gm(2),P<256)n[f++]=P;else if(P==256){ie=d,p=null;break}else{var ae=P-254;if(P>264){var D=P-257,F=qp[D];ae=dm(e,d,(1<<F)-1)+Qp[D],d+=F}var oe=m[fm(e,d)&re],se=oe>>4;oe||gm(3),d+=oe&15;var M=tm[se];if(se>3){var F=Jp[se];M+=fm(e,d)&(1<<F)-1,d+=F}if(d>_){c&&gm(0);break}s&&l(f+131072);var I=f+ae;if(f<M){var ce=a-M,le=Math.min(M,I);for(ce+f<0&&gm(3);f<le;++f)n[f]=r[ce+f]}for(;f<I;++f)n[f]=n[f-M]}}t.l=p,t.p=ie,t.b=f,t.f=u,p&&(u=1,t.m=h,t.d=m,t.n=g)}while(!u);return f!=n.length&&o?mm(n,0,f):n.subarray(0,f)},vm=new Wp(0),ym=function(e){(e[0]!=31||e[1]!=139||e[2]!=8)&&gm(6,`invalid gzip data`);var t=e[3],n=10;t&4&&(n+=(e[10]|e[11]<<8)+2);for(var r=(t>>3&1)+(t>>4&1);r>0;r-=!e[n++]);return n+(t&2)},bm=function(e){var t=e.length;return(e[t-4]|e[t-3]<<8|e[t-2]<<16|e[t-1]<<24)>>>0};function xm(e,t){var n=ym(e);return n+8>e.length&&gm(6,`invalid gzip data`),_m(e.subarray(n,-8),{i:2},t&&t.out||new Wp(bm(e)),t&&t.dictionary)}var Sm=typeof TextDecoder<`u`&&new TextDecoder;try{Sm.decode(vm,{stream:!0})}catch{}var Cm=new K,wm=class{constructor(e,t,n,r){this.name=e,this.meta=t,this.mats=t.mats,this.bonesDef=t.bones;let i=t.nv,a=t.off,o=e=>r+a[e],s=new Uint16Array(n.buffer,n.byteOffset+o(0),i*3),c=new Float32Array(i*3),l=t.bmin,u=t.bmax;for(let e=0;e<i;e++)for(let t=0;t<3;t++)c[e*3+t]=l[t]+s[e*3+t]/65535*(u[t]-l[t]);this.position=new ur(c,3),this.normal=new ur(new Int8Array(n.buffer,n.byteOffset+o(1),i*3).slice(),3,!0),this.matIds=new Uint8Array(n.buffer,n.byteOffset+o(2),i*4).slice(),this.skinIndex=new ur(new Uint16Array(new Uint8Array(n.buffer,n.byteOffset+o(3),i*4)),4),this.skinWeight=new ur(new Uint8Array(n.buffer,n.byteOffset+o(4),i*4).slice(),4,!0),this.misc=new Uint8Array(n.buffer,n.byteOffset+o(5),i*4).slice(),this.index=new ur(t.wide?new Uint32Array(n.buffer.slice(n.byteOffset+o(6),n.byteOffset+o(6)+t.ni*4)):new Uint16Array(n.buffer.slice(n.byteOffset+o(6),n.byteOffset+o(6)+t.ni*2)),1),this.flow=t.flow?new ur(new Int8Array(n.buffer,n.byteOffset+o(7),i*3).slice(),3,!0):null,this.nv=i,this.furBaked=e.startsWith(`mouse`)}geometry(e={},{mirror:t=!1}={}){let n=this.nv,r=this.mats.map(t=>{let n={...t,...e[t.name]||{}};return typeof n.color==`number`?Cm.set(n.color):Cm.setRGB(n.color[0],n.color[1],n.color[2],Ge),{r:Cm.r,g:Cm.g,b:Cm.b,rough:n.rough??.7,metal:n.metal??0,emit:n.emit??0,fur:n.fur??0,skin:n.skin??0}}),i=new Float32Array(n*3),a=new Float32Array(n*3),o=new Uint8Array(n*4),s=this.matIds,c=this.misc;for(let e=0;e<n;e++){let t=r[s[e*4]],n=r[s[e*4+1]],l=s[e*4+2]/255,u=1-l;i[e*3]=t.r*u+n.r*l,i[e*3+1]=t.g*u+n.g*l,i[e*3+2]=t.b*u+n.b*l,a[e*3]=t.rough*u+n.rough*l,a[e*3+1]=t.metal*u+n.metal*l,a[e*3+2]=t.emit*u+n.emit*l,o[e*4]=c[e*4],o[e*4+1]=c[e*4+1],o[e*4+2]=this.furBaked?c[e*4+2]:Math.round(255*(t.fur*u+n.fur*l)),o[e*4+3]=Math.round(255*(t.skin*u+n.skin*l))}let l=new Tr;if(t){let e=this.position.array.slice(),t=this.normal.array.slice(),r=this.index.array.slice();for(let r=0;r<n;r++)e[r*3]=-e[r*3],t[r*3]=-t[r*3];for(let e=0;e<r.length;e+=3){let t=r[e];r[e]=r[e+2],r[e+2]=t}l.setAttribute(`position`,new ur(e,3)),l.setAttribute(`normal`,new ur(t,3,!0)),l.setIndex(new ur(r,1))}else l.setAttribute(`position`,this.position),l.setAttribute(`normal`,this.normal),l.setIndex(this.index);return this.flow&&!t&&l.setAttribute(`aFlow`,this.flow),l.setAttribute(`skinIndex`,this.skinIndex),l.setAttribute(`skinWeight`,this.skinWeight),l.setAttribute(`color`,new ur(i,3)),l.setAttribute(`aPbr`,new ur(a,3)),l.setAttribute(`aMisc`,new ur(o,4,!0)),l.computeBoundingSphere(),l.computeBoundingBox(),l}bones(e=e=>e,{mirror:t=!1}={}){let n={},r=[],i=[];for(let a of this.bonesDef){let o=new ci;o.name=e(a.name),o.position.set(t?-a.pos[0]:a.pos[0],a.pos[1],a.pos[2]),o.rotation.set(a.rot[0],t?-a.rot[1]:a.rot[1],t?-a.rot[2]:a.rot[2]),o.userData.rest=o.quaternion.clone(),o.userData.restPos=o.position.clone(),n[a.name]=o,r.push(o),a.parent?n[a.parent].add(o):i.push(o)}return{list:r,byName:n,roots:i}}},Tm=class{constructor(){this.models={}}async load(e){let t=await fetch(e);if(!t.ok)throw Error(`could not load `+e);let n;if(e.split(`?`)[0].endsWith(`.txt`)){let e=atob((await t.text()).trim());n=new Uint8Array(e.length);for(let t=0;t<e.length;t++)n[t]=e.charCodeAt(t)}else n=new Uint8Array(await t.arrayBuffer());n[0]===31&&n[1]===139&&(n=xm(n));let r=new DataView(n.buffer,n.byteOffset,4).getUint32(0,!0),i=JSON.parse(new TextDecoder().decode(n.subarray(4,4+r))),a=4+r+(4-(4+r)%4)%4;for(let[e,t]of Object.entries(i.models))this.models[e]=new wm(e,t,n,a);return this}get(e){let t=this.models[e];if(!t)throw Error(`no model `+e);return t}has(e){return!!this.models[e]}},Em=new G,Dm=new G,Om=new G,km=new G,Am=new G,jm=new Ct,Mm=new qt,Nm=new G(0,-1,0),Pm=`y.lean.turn.tilt.bend.twist.side.headP.headY.headR.aLp.aLa.aLt.aLe.aRp.aRa.aRt.aRe.lLp.lLs.lLk.lLa.lRp.lRs.lRk.lRa.mouth.brow.eye.lookX.lookY.gripL.gripR`.split(`.`);function Fm(e={}){let t={};for(let e of Pm)t[e]=0;return t.eye=1,Object.assign(t,e)}var Im=null;function Lm(){return Im||(Im={body:ap({detail:.15,detailScale:58}),skin:ap({detail:.13,detailScale:60}),cloth:ap({detail:.3,detailScale:58,side:2})}),Im}var Rm=new Ct,zm=new rn;function Bm(e,t){e.quaternion.copy(e.userData.rest).slerp(t.quaternion,.5)}var Vm=class{constructor(e,t={}){let n=this.opt=Object.assign({body:`cookSlim`,head:`cookA`,scale:1,skin:0xf0c3a2,iris:4861206,palette:{},buttons:0xd8d2c6},t),r=this.root=new Sn;r.scale.setScalar(n.scale);let i=this.skin=new Sn;r.add(i);let a=Lm(),o=new K(n.skin),s=(e,t,n)=>{let r=o.clone().multiplyScalar(e);return t&&r.lerp(new K(n),t),r.getHex()},c=Object.assign({skin:{color:n.skin},lip:{color:s(.95,.2,0xb5564e)},socket:{color:s(.78,.12,9062970)},blush:{color:s(1,.13,0xe56f5c)},stubble:{color:s(.72,.3,4866104)}},Object.fromEntries(Object.entries(n.palette).map(([e,t])=>[e,typeof t==`object`?t:{color:t}]))),l=e.get(`body.`+n.body),u=l.bones(),d=this.B=u.byName;u.roots[0].updateMatrixWorld(!0);let f=new fi(u.list);r.add(u.roots[0]),this.HIP=l.bonesDef[0].pos[1],this.UP=Math.abs(l.bonesDef.find(e=>e.name===`elL`).pos[1]),this.FORE=Math.abs(l.bonesDef.find(e=>e.name===`handL`).pos[1]);let p=(e,t,n,r,a)=>{let o=new si(e.geometry(c,a),t);return o.bind(new fi(n,r),new qt),o.frustumCulled=!1,o.castShadow=!0,o.receiveShadow=!0,i.add(o),o},m=(e,t,n=!1)=>{let r=e.bones(e=>e,{mirror:n});r.roots[0].updateMatrixWorld(!0);let i=r.list.map(e=>e.matrixWorld.clone().invert()),a=[],o={};for(let r of e.bonesDef){let e=t[r.name];e||(e=new ci,e.name=r.name,e.position.set(n?-r.pos[0]:r.pos[0],r.pos[1],r.pos[2]),e.rotation.set(r.rot[0],n?-r.rot[1]:r.rot[1],n?-r.rot[2]:r.rot[2]),e.userData.restPos=e.position.clone(),e.userData.rest=e.quaternion.clone(),o[r.parent].add(e)),o[r.name]=e,a.push(e)}return{bones:a,inv:i,byName:o}};this.meshes={hi:[],lo:[]};let h=new si(l.geometry(c),a.body);if(h.bind(f,new qt),h.frustumCulled=!1,h.castShadow=!0,h.receiveShadow=!0,i.add(h),this.meshes.hi.push(h),e.has(`body.`+n.body+`.lo`)){let t=new si(e.get(`body.`+n.body+`.lo`).geometry(c),a.body);t.bind(f,new qt),t.frustumCulled=!1,t.castShadow=!0,t.receiveShadow=!0,t.visible=!1,i.add(t),this.meshes.lo.push(t)}let g=e.get(`head.`+n.head),_=m(g,{neck:d.neck,head:d.head});if(this.meshes.hi.push(p(g,a.skin,_.bones,_.inv)),e.has(`head.`+n.head+`.lo`)){let t=p(e.get(`head.`+n.head+`.lo`),a.skin,_.bones,_.inv);t.visible=!1,this.meshes.lo.push(t)}for(let e of[`jaw`,`browL`,`browR`,`lidUL`,`lidUR`,`lidDL`,`lidDR`])d[e]=_.byName[e];let v=e.get(`hand`),y=m(v,{hand:d.handL},!1),b=m(v,{hand:d.handR},!0),x=p(v,a.skin,y.bones,y.inv),S=p(v,a.skin,b.bones,b.inv,{mirror:!0});this.hands=[x,S],this.meshes.hi.push(x,S),this.bodyMeshes=i.children.filter(e=>e.geometry===h.geometry||this.meshes.lo[0]&&e===this.meshes.lo[0]);for(let e of i.children)this.bodyMeshes.includes(e)||(e.castShadow=!1);if(this.fingers=[y.byName,b.byName],e.has(`body.`+n.body+`.cloth`)){let t=new si(e.get(`body.`+n.body+`.cloth`).geometry(c),a.cloth);t.bind(f,new qt),t.frustumCulled=!1,t.castShadow=!1,t.receiveShadow=!0,i.add(t),this.cloth=t}this.eyes=[];for(let e of g.meta.extra.eyes){let t=cp({iris:n.iris,iris2:new K(n.iris).lerp(new K(0xd8a860),.35).getHex(),irisR:.6,pupil:.4,sclera:0xf2ede6,veins:.5}),r=new Yr(sp(),t);r.position.fromArray(e.pos),r.rotation.set(e.rot[0],e.rot[1],e.rot[2]),r.scale.setScalar(e.r),r.castShadow=!1,d.head.add(r),this.eyes.push({mat:t,s:e.s})}let C=l.meta.extra&&l.meta.extra.buttons;if(C&&C.length&&n.buttons!==null){let e={};for(let[t,n,r,i]of C)(e[i]=e[i]||[]).push([t,n,r]);for(let[t,i]of Object.entries(e)){let e=new G;d[t].updateWorldMatrix(!0,!1);let a=d[t].matrixWorld.clone().invert(),o=r.matrixWorld,s=new tf;for(let[t,r,c]of i)e.set(t,r,c).applyMatrix4(o).applyMatrix4(a),s.add(X.sphere(.27,10,7),{pos:[e.x,e.y,e.z+.02],scale:[1,1,.55],color:n.buttons,rough:.35});let c=s.mesh(Hd);c.castShadow=!1,d[t].add(c)}}this.j={hips:d.hips,spine:d.spine,chest:d.chest,head:d.head,arms:[{sh:d.shL,el:d.elL,hand:d.handL,s:1},{sh:d.shR,el:d.elR,hand:d.handR,s:-1}],legs:[{hip:d.hipL,knee:d.kneeL,ankle:d.ankleL,s:1},{hip:d.hipR,knee:d.kneeR,ankle:d.ankleR,s:-1}]};for(let e of this.j.arms)e.sh.rotation.order=`YZX`;for(let e of this.j.legs)e.hip.rotation.order=`YZX`;this.pose=Fm(),this.ikOn=[!1,!1],this.lod=!1,this.blinkT=1+Math.random()*3,this.blink=0,this.dartT=.5,this.dart=new W,this.dartTo=new W,this.bellySp=new nd(70,7,0),this.apronSp=[new nd(55,7,0),new nd(55,7,0)],this.lastY=0,this.apply()}setLod(e){if(e!==this.lod&&this.meshes.lo.length){this.lod=e;for(let t of this.meshes.hi)t.visible=!e;for(let t of this.meshes.lo)t.visible=e}}setShadows(e){if(e!==this.shadows){this.shadows=e;for(let t of this.bodyMeshes)t.castShadow=e}}hold(e,t,n=[0,-1.9,.8],r=[0,0,0]){let i=this.j.arms[e>0?0:1],a=new Sn;return a.position.set(n[0],n[1],n[2]),a.rotation.set(r[0],r[1],r[2]),a.add(t),i.hand.add(a),this.pose[e>0?`gripL`:`gripR`]=1,this.gripHold=this.gripHold||{},this.gripHold[e>0?`gripL`:`gripR`]=1,a}apply(e=.016){let t=this.pose,n=this.j,r=this.B;n.hips.position.y=this.HIP+t.y,n.hips.rotation.set(t.lean,t.turn,t.tilt,`YXZ`),r.spine.rotation.set(t.bend*.5,t.twist*.45,t.side*.5,`YXZ`),r.chest.rotation.set(t.bend*.5,t.twist*.55,t.side*.5,`YXZ`),r.neck.rotation.set(t.headP*.35,t.headY*.4,t.headR*.4,`YXZ`),r.head.rotation.set(t.headP*.65,t.headY*.6,t.headR*.6,`YXZ`);for(let e of n.arms){let n=e.s>0,r=+!n;this.ikOn[r]||(e.sh.rotation.set(-(n?t.aLp:t.aRp),n?t.aLt:t.aRt,e.s*(n?t.aLa:t.aRa)),e.el.rotation.set(-(n?t.aLe:t.aRe),0,0)),this.finishArm(r);let i=Math.max(n?t.gripL:t.gripR,this.gripHold&&this.gripHold[n?`gripL`:`gripR`]||0),a=this.fingers[r];a.f1.rotation.x=-(.16+i*1.15),a.f2.rotation.x=-(.22+i*1.45),a.thumb.rotation.set(-.3-i*.35,0,e.s*(-.55+i*.3)),a.thumb2.rotation.x=-(.2+i*.7)}for(let i of n.legs){let n=i.s>0,a=n?`L`:`R`,o=+!n,s=n?t.lLp:t.lRp;i.hip.rotation.set(-s,0,i.s*(n?t.lLs:t.lRs)),i.knee.rotation.x=n?t.lLk:t.lRk,i.ankle.rotation.x=-(n?t.lLa:t.lRa),Bm(r[`hipH`+a],i.hip),Bm(r[`kneeH`+a],i.knee);let c=this.apronSp[o];c.target=Math.max(0,s)*.62+Math.min(0,s)*.12,c.step(Math.min(e,.05)),r[`apron`+a].rotation.x=-J(c.x,-.3,1.5)}let i=e>1e-4?(t.y-this.lastY)/e:0;this.lastY=t.y,this.bellySp.target=J(-i*.02,-.5,.5),this.bellySp.step(Math.min(e,.05)),r.belly.position.copy(r.belly.userData.restPos),r.belly.position.y+=J(this.bellySp.x,-.5,.5);let a=J(t.mouth,0,1.3);r.jaw.rotation.x=a*.4,this.blinkT-=e,this.blinkT<0&&(this.blinkT=1.5+Math.random()*4,this.blink=t.eye>1.25?0:1),this.blink>0&&(this.blink=Math.max(0,this.blink-e*7));let o=this.blink,s=Ju(o>.62?(1-o)/.38:o/.62);this.dartT-=e,this.dartT<0&&(this.dartT=.3+Math.random()*1.2,this.dartTo.set((Math.random()-.5)*.12,(Math.random()-.5)*.08)),this.dart.lerp(this.dartTo,1-Math.exp(-35*Math.min(e,.05)));let c=J(t.eye*(1-s),0,1.5),l=t.lookX+this.dart.x,u=t.lookY+this.dart.y;for(let e=0;e<2;e++){let n=e===0?1:-1,i=e===0?`L`:`R`,a=r[`brow`+i];a.position.copy(a.userData.restPos),a.position.y+=(t.eye-1)*.5-Math.max(0,t.brow)*.32+Math.max(0,-t.brow)*.2,a.position.x-=n*Math.max(0,t.brow)*.12,a.rotation.set(0,0,n*t.brow*.42);let o=Y(.62,-.3,J(c))-Math.max(0,c-1)*.7+Math.max(0,t.brow)*.14-u*.16*J(c),s=Y(-.26,0,J(c))+Math.max(0,c-1)*.2-Math.max(0,t.brow)*.1,d=r[`lidU`+i],f=r[`lidD`+i];d.quaternion.copy(d.userData.rest).multiply(Rm.setFromEuler(zm.set(o,0,n*Math.max(0,t.brow)*.22))),f.quaternion.copy(f.userData.rest).multiply(Rm.setFromEuler(zm.set(s,0,0))),lp(this.eyes[e].mat,l*.6-n*.1,u*.5,.24-o)}}finishArm(e){let t=this.j.arms[e],n=e===0?`L`:`R`,r=this.B,i=Am.set(0,-1,0).applyQuaternion(t.sh.quaternion),a=J((i.y+.35)/1.35,0,1),o=J(i.z,-1,1);r[`clav`+n].rotation.set(0,t.s*o*-.28,t.s*a*.5),Bm(r[`shH`+n],t.sh),Bm(r[`elH`+n],t.el)}reach(e,t,n=null){let r=e>0?0:1,i=this.j.arms[r];this.ikOn[r]=!0;let a=i.sh.parent,o=a.parent;o.updateWorldMatrix(!0,!1),Em.copy(t).applyMatrix4(Mm.copy(o.matrixWorld).invert()).sub(a.position).sub(i.sh.position);let s=Em.length()||1;a.rotation.set(0,i.s*J(Em.z/s,-1,1)*-.28,i.s*J((Em.y/s+.35)/1.35,0,1)*.5),a.updateWorldMatrix(!1,!1);let c=Mm.copy(a.matrixWorld).invert(),l=Em.copy(t).applyMatrix4(c).sub(i.sh.position),u=this.UP,d=this.FORE+1.6,f=l.length(),p=J(f,Math.abs(u-d)+.05,u+d-.02);f<1e-4?l.set(0,-1,0):l.multiplyScalar(p/f),f=p;let m=Dm.copy(l).normalize(),h=Om;n?h.copy(n).applyMatrix4(c).sub(i.sh.position):h.set(e*4,-2,-3),h.addScaledVector(m,-h.dot(m)),h.lengthSq()<1e-6&&h.set(e,0,0),h.normalize();let g=J((u*u+f*f-d*d)/(2*u*f),-1,1),_=Math.acos(g),v=km.copy(m).multiplyScalar(Math.cos(_)).addScaledVector(h,Math.sin(_));i.sh.quaternion.setFromUnitVectors(Nm,v);let y=Am.copy(l).addScaledVector(v,-u).normalize();y.applyQuaternion(jm.copy(i.sh.quaternion).invert()),i.el.quaternion.setFromUnitVectors(Nm,y);let b=r===0?`L`:`R`;Bm(this.B[`shH`+b],i.sh),Bm(this.B[`elH`+b],i.el)}ikOff(e){let t=e>0?0:1;this.ikOn[t]=!1}handPos(e,t=new G){let n=this.j.arms[e>0?0:1];return n.hand.updateWorldMatrix(!0,!1),t.set(0,-1.6,.3).applyMatrix4(n.hand.matrixWorld)}headPos(e=new G){return this.j.head.updateWorldMatrix(!0,!1),e.set(0,2.7,0).applyMatrix4(this.j.head.matrixWorld)}};function Hm(e,t){e=(e%1+1)%1;for(let n=0;n<t.length-1;n++)if(e<=t[n+1][0]){let r=(e-t[n][0])/(t[n+1][0]-t[n][0]);return t[n][1]+(t[n+1][1]-t[n][1])*(r*r*(3-2*r))}return t[0][1]}var Um={stand(e,t=0,n=1){let r=Math.sin(t*2.1);return e.y=.06*r,e.lean=.02,e.turn=0,e.tilt=0,e.bend=.04+.01*r,e.twist=0,e.side=0,e.headP=0,e.headY=0,e.headR=0,e.aLp=.08,e.aLa=.12,e.aLt=0,e.aLe=.25,e.aRp=.08,e.aRa=.12,e.aRt=0,e.aRe=.25,e.lLp=0,e.lLs=.05,e.lLk=.04,e.lLa=0,e.lRp=0,e.lRs=.05,e.lRk=.04,e.lRa=0,e.mouth=.05,e.brow=0,e.eye=1,e.lookX=0,e.lookY=0,e},walk(e,t,n=1,r=1){let i=Math.sin(t),a=Math.cos(t);return e.y=-.25*n+.28*n*Math.abs(a),e.lean=.06*n,e.tilt=.04*i*n,e.twist=-.12*i*n,e.turn=.08*i*n,e.lLp=.55*i*n,e.lLk=(.15+.85*Math.max(0,a))*n,e.lLa=-.2*i*n,e.lLs=.04,e.lRp=-.55*i*n,e.lRk=(.15+.85*Math.max(0,-a))*n,e.lRa=.2*i*n,e.lRs=.04,r&&(e.aLp=-.5*i*n*r,e.aRp=.5*i*n*r,e.aLe=.35+.2*n,e.aRe=.35+.2*n,e.aLa=.14,e.aRa=.14),e},run(e,t,n=1){let r=t/(Math.PI*2),i=Math.cos(t),a=Math.sin(t),o=[[0,.55],[.18,.02],[.38,-.52],[.56,-.15],[.8,.95],[1,.55]],s=[[0,.25],[.16,.5],[.38,.32],[.58,1.9],[.8,1.25],[1,.25]],c=[[0,.15],[.18,0],[.38,-.65],[.6,-.3],[.85,.1],[1,.15]];return e.lLp=Hm(r,o)*n+.1,e.lLk=Hm(r,s)*(.5+.5*n),e.lLa=Hm(r,c),e.lLs=.04,e.lRp=Hm(r+.5,o)*n+.1,e.lRk=Hm(r+.5,s)*(.5+.5*n),e.lRa=Hm(r+.5,c),e.lRs=.04,e.y=-.85+.8*Math.abs(Math.sin(t-1.13)),e.lean=.26*n,e.bend=.2,e.tilt=.05*a,e.turn=-.13*i*n,e.twist=.3*i*n,e.headY=-.12*i*n,e.headP=-.08+.04*Math.sin(2*t),e.aLp=.15-.95*i*n,e.aRp=.15+.95*i*n,e.aLe=1.55+.3*i,e.aRe=1.55-.3*i,e.aLa=.22,e.aRa=.22,e.gripL=.9,e.gripR=.9,e},shout(e,t,n=1){let r=Math.sin(t*17);return e.mouth=Y(e.mouth,.75+.35*Math.abs(Math.sin(t*11)),n),e.brow=Y(e.brow,1,n),e.eye=Y(e.eye,1.2,n),e.headR+=.06*r*n,e.headP+=-.08*n+.04*Math.sin(t*23)*n,e.bend+=.08*n,e}},Wm=0xf4f1ea;function Gm(e,t=[]){let n=n=>{let r=new Vm(e,n);return t.push(r),r};return{chef:()=>n({body:`chef`,head:`chef`,scale:1.06,skin:0xf0c9b0,iris:4861206,palette:{jacket:Wm,apron:0xe2dccd,trousers:4014928,trim:0xc8231f,hair:2299150,hat:0xfaf8f3}}),cookA:()=>n({body:`cookSlim`,head:`cookA`,skin:0xe6b494,iris:3824182,palette:{jacket:Wm,apron:3107654,trousers:2040102,hair:4860950,hat:Wm}}),cookB:()=>n({body:`cookStout`,head:`cookB`,scale:.97,skin:0xcc9773,iris:3021840,palette:{jacket:Wm,apron:0xb8261b,trousers:2040102,hair:1774352,hat:3108787},buttons:null}),cookC:()=>n({body:`cookSlim`,head:`cookC`,scale:1.01,skin:0xf5d0b6,iris:4026255,palette:{jacket:Wm,apron:0xe9e4d8,trousers:2829878,hair:0xb08a4a,hat:Wm}}),waiterA:()=>n({body:`waiter`,head:`waiter`,skin:0xe6b494,iris:3021840,palette:{jacket:Wm,trim:1579036,apron:1447450,trousers:1184276,hair:1380365},buttons:null}),handA:()=>n({body:`cookStout`,head:`handA`,scale:1.05,skin:0xcf9a78,iris:3021840,palette:{jacket:0xb9c4c9,apron:0xd8cdb4,trousers:6647932,hair:1774352,hat:0x9a2f24},buttons:null}),handB:()=>n({body:`cookSlim`,head:`handB`,scale:.98,skin:0xf5d0b6,iris:5208661,palette:{jacket:0xb9c4c9,apron:0xd8cdb4,trousers:6647932,hair:9059604,hat:4022159},buttons:null})}}var Km=.6,qm=.62,Jm=24/(Km*Km),Ym=Jm*Km/2,Xm=.13,Zm=.16,Qm=class{constructor(){this.listeners=[],this.reset()}reset(e=0){this.lane=e,this.x=e*Z.lane,this.fromX=this.x,this.laneT=1,this.y=0,this.vy=0,this.air=!1,this.airT=0,this.slideT=-1,this.vx=0,this.buffer=null,this.bufferT=0,this.locked=!1,this.hold=!1}on(e){this.listeners.push(e)}emit(e,t){for(let n of this.listeners)n(e,t)}get sliding(){return this.slideT>=0}get height(){return this.sliding?.75:1.6}input(e){if(!this.locked){if(e===`left`||e===`right`){let t=e===`left`?-1:1,n=this.lane+t;if(n<-1||n>1){this.emit(`bump`,t);return}this.lane=n,this.fromX=this.x,this.laneT=0,this.emit(`lane`,t)}else e===`up`?this.air?(this.buffer=`up`,this.bufferT=Zm):this._jump():e===`down`&&(this.air?(this.vy=Math.min(this.vy,-34),this.buffer=`down`,this.bufferT=.4,this.emit(`dive`)):this._slide())}}_jump(){this.slideT=-1,this.air=!0,this.airT=0,this.vy=Ym,this.emit(`jump`)}_slide(){this.slideT=0,this.emit(`slide`)}update(e){let t=this.lane*Z.lane,n=this.x;if(this.laneT<1?(this.laneT=Math.min(1,this.laneT+e/Xm),this.x=this.fromX+(t-this.fromX)*Qu.outCubic(this.laneT)):this.x=t,this.vx=e>0?(this.x-n)/e:0,this.air&&(this.airT+=e,this.vy-=Jm*e,this.y+=this.vy*e,this.y<=0)){this.y=0,this.air=!1;let e=J(-this.vy/Ym,.6,1.8);this.vy=0,this.emit(`land`,e),this.buffer===`up`&&this.bufferT>0?this._jump():this.buffer===`down`&&this.bufferT>0&&this._slide(),this.buffer=null}this.slideT>=0&&(this.slideT+=e,this.hold&&this.slideT>.341&&(this.slideT=qm*.55),this.slideT>=.62&&(this.slideT=-1,this.emit(`slideEnd`))),this.hold=!1,this.bufferT>0&&(this.bufferT-=e)}get jumpU(){return J(this.airT/Km)}get vyN(){return J(this.vy/Ym,-1,1)}get slideU(){return J(this.slideT/qm)}};new G,new G;var $m=new qt,eh=.86,th={dist:6.4,height:3.2,ahead:5.5,lookY:1.5,yaw:0,side:0,fovH:40,follow:.6,followY:.35,roll:0,lag:9,vmax:72},nh=class{constructor(e){this.app=e,this.cam=e.camera,this.pos=new G,this.tgt=new G,this.fovH=46,this.roll=0,this.wantPos=new G,this.wantTgt=new G,this.wantFov=46,this.wantRoll=0,this.fromPos=new G,this.fromTgt=new G,this.fromFov=46,this.fromRoll=0,this.blendT=1,this.blendDur=0,this.doCut=!0,this.trauma=0,this.time=0,this.heading=0,this.headingInit=!1,this.kick=0,this.right=new G(1,0,0)}cut(){this.doCut=!0,this.headingInit=!1}blend(e=.6){this.fromPos.copy(this.pos),this.fromTgt.copy(this.tgt),this.fromFov=this.fovH,this.fromRoll=this.roll,this.blendT=0,this.blendDur=e}shake(e){this.trauma=Math.min(1,this.trauma+e)}punch(e=4){this.kick=Math.max(this.kick,e)}free(e,t,n,r,i,a,o=46,s=0){this.wantPos.set(e,t,n),this.wantTgt.set(r,i,a),this.wantFov=o,this.wantRoll=s,this.lag=0,this.wantVmax=72}rig(e,t,n,r,i){let a=e.heading;this.headingInit?this.heading=Zu(this.heading,a,5.5,i):(this.heading=a,this.headingInit=!0);let o=this.heading+r.yaw,s=Math.sin(o),c=Math.cos(o),l=e.x+e.rx*t*r.follow,u=e.z+e.rz*t*r.follow,d=e.y+n*r.followY,f=-c,p=s,m=r.dist*eh,h=r.height*.9299999999999999;this.wantPos.set(l-s*m+f*r.side,d+h,u-c*m+p*r.side),this.wantTgt.set(l+Math.sin(this.heading)*r.ahead*Math.cos(r.yaw),d+r.lookY,u+Math.cos(this.heading)*r.ahead*Math.cos(r.yaw)),this.wantFov=r.fovH,this.wantRoll=r.roll,this.lag=r.lag,this.wantVmax=r.vmax}update(e,t=e){if(this.time+=t,this.cutFrame=this.doCut,this.doCut)this.pos.copy(this.wantPos),this.tgt.copy(this.wantTgt),this.fovH=this.wantFov,this.roll=this.wantRoll,this.doCut=!1,this.blendT=1;else if(this.blendT<1){this.blendT=Math.min(1,this.blendT+t/Math.max(.001,this.blendDur));let e=Yu(this.blendT);this.pos.lerpVectors(this.fromPos,this.wantPos,e),this.tgt.lerpVectors(this.fromTgt,this.wantTgt,e),this.fovH=Y(this.fromFov,this.wantFov,e),this.roll=Y(this.fromRoll,this.wantRoll,e)}else if(this.lag>0){let t=this.lag;this.pos.x=Xu(this.pos.x,this.wantPos.x,t,e),this.pos.y=Xu(this.pos.y,this.wantPos.y,t*.8,e),this.pos.z=Xu(this.pos.z,this.wantPos.z,t,e),this.tgt.x=Xu(this.tgt.x,this.wantTgt.x,t*1.3,e),this.tgt.y=Xu(this.tgt.y,this.wantTgt.y,t,e),this.tgt.z=Xu(this.tgt.z,this.wantTgt.z,t*1.3,e),this.fovH=Xu(this.fovH,this.wantFov,4,e),this.roll=Xu(this.roll,this.wantRoll,5,e)}else this.pos.copy(this.wantPos),this.tgt.copy(this.wantTgt),this.fovH=this.wantFov,this.roll=this.wantRoll;this.trauma=Math.max(0,this.trauma-t*1.6),this.kick=Xu(this.kick,0,7,t);let n=this.trauma*this.trauma,r=this.time,i=this.cam,a=td(r*.7)*.05+td(r*31+5)*n*.55,o=td(r*.6+9)*.04+td(r*37+17)*n*.5,s=td(r*29+40)*n*.35;i.position.set(this.pos.x+a,Math.max(.35,this.pos.y+o),this.pos.z+s),i.up.set(0,1,0),i.lookAt(this.tgt.x,this.tgt.y,this.tgt.z);let c=this.roll+td(r*23+70)*n*.06;c&&i.rotateZ(c),this.vmax=Xu(this.vmax??72,this.wantVmax??72,4,t),this.app.setFov(this.fovH+this.kick,this.vmax),i.updateMatrixWorld(),$m.extractRotation(i.matrixWorld),this.right.set(1,0,0).applyMatrix4($m)}},rh=Math.random,ih=class{constructor(e){this.ps=e}n(e){return Math.max(1,Math.round(e*this.ps.scale))}dust(e,t,n,r=4,i=2,a=.7,o=[.75,.68,.58]){for(let s=0,c=this.n(r);s<c;s++){let r=rh()*6.283,s=i*(.4+rh()*.8);this.ps.emit({x:e,y:t+.08,z:n,vx:Math.cos(r)*s,vy:.5+rh()*1.2,vz:Math.sin(r)*s,life:.35+rh()*.3,size:[a*.5,a*1.8],color:o,alpha:.32,tex:wd.PUFF,drag:3})}}ring(e,t,n,r=2.2,i=[.9,.85,.75],a=.5){this.ps.emit({x:e,y:t+.12,z:n,life:.32,size:[r*.3,r],color:i,alpha:a,tex:wd.RING,rot:0,fadeIn:.05})}sparkle(e,t,n,r=7,i=[3.2,2.3,.5]){for(let a=0,o=this.n(r);a<o;a++){let r=rh()*6.283,a=3+rh()*5;this.ps.emit({x:e,y:t,z:n,vx:Math.cos(r)*a,vy:2+rh()*5,vz:Math.sin(r)*a,life:.3+rh()*.3,size:[.5,.05],color:i,alpha:1,add:1,tex:wd.GLINT,drag:3.5,grav:6,spin:(rh()-.5)*8})}this.ps.emit({x:e,y:t,z:n,life:.22,size:[.5,2.4],color:i,alpha:.55,add:1,tex:wd.PUFF,fadeIn:.02})}stars(e,t,n,r=8,i=[3.5,3,.8]){for(let a=0,o=this.n(r);a<o;a++){let r=a/o*6.283+rh(),s=5+rh()*5;this.ps.emit({x:e,y:t,z:n,vx:Math.cos(r)*s,vy:4+rh()*6,vz:Math.sin(r)*s,life:.5+rh()*.4,size:[.9,.2],color:i,alpha:1,add:.6,tex:wd.STAR,drag:2.2,grav:14,spin:(rh()-.5)*14})}this.ps.emit({x:e,y:t,z:n,life:.16,size:[1,5],color:[3,3,2.4],alpha:.8,add:1,tex:wd.PUFF,fadeIn:.02})}sparks(e,t,n,r=10,i=0,a=0,o=[4,2.4,.6]){for(let s=0,c=this.n(r);s<c;s++)this.ps.emit({x:e,y:t,z:n,vx:i*(3+rh()*6)+(rh()-.5)*5,vy:2+rh()*7,vz:a*(3+rh()*6)+(rh()-.5)*5,life:.25+rh()*.35,size:[.28,.04],color:o,alpha:1,add:1,tex:wd.GLINT,grav:22,drag:1,floor:t-.05})}flour(e,t,n,r=16,i=3,a=[.98,.96,.9]){for(let o=0,s=this.n(r);o<s;o++){let r=rh()*6.283,o=i*(.3+rh());this.ps.emit({x:e+Math.cos(r)*.5,y:t+rh()*.8,z:n+Math.sin(r)*.5,vx:Math.cos(r)*o,vy:1+rh()*4,vz:Math.sin(r)*o,life:1+rh()*1.1,size:[1.2,4.5+rh()*2.5],color:a,alpha:.42,tex:rh()<.5?wd.SMOKE:wd.PUFF,drag:2.2,spin:(rh()-.5)*1.5})}}chunks(e,t,n,r=10,i=[.8,.1,.06],a=7,o=.35){for(let s=0,c=this.n(r);s<c;s++){let r=rh()*6.283,s=a*(.3+rh()*.8);this.ps.emit({x:e,y:t,z:n,vx:Math.cos(r)*s,vy:3+rh()*a,vz:Math.sin(r)*s,life:.7+rh()*.6,size:[o,o*.7],color:i,alpha:1,tex:wd.CRUMB,grav:26,drag:.6,floor:.08,spin:(rh()-.5)*12,fadeIn:.02})}}streaks(e,t,n,r,i,a=3,o=[1,1,1]){for(let s=0,c=this.n(a);s<c;s++)this.ps.emit({x:e+(rh()-.5)*1.2,y:t+rh()*1.4,z:n+(rh()-.5)*1.2,vx:r*10,vz:i*10,life:.18,size:[1.6,2.4],rot:Math.atan2(-i,r),color:o,alpha:.25,tex:wd.STREAK,stretch:2})}},ah=.2,oh=class{constructor(e,t=null){let n=[],r=[],i=(e,t)=>{n.push(e),r.push(t)},a=[];for(let t=0;t<e.length;t++){let n=e[t];if(t===0||t===e.length-1||!n.r){a.push({x:n.x,z:n.z});continue}let r=e[t-1],i=e[t+1],o=n.x-r.x,s=n.z-r.z,c=i.x-n.x,l=i.z-n.z,u=Math.hypot(o,s),d=Math.hypot(c,l);o/=u,s/=u,c/=d,l/=d;let f=J(o*c+s*l,-1,1),p=Math.acos(f);if(p<.001){a.push({x:n.x,z:n.z});continue}let m=Math.min(n.r*Math.tan(p/2),u*.49,d*.49),h=m/Math.tan(p/2),g=n.x-o*m,_=n.z-s*m,v=o*l-s*c>0?1:-1,y=g+-s*h*v,b=_+o*h*v,x=Math.atan2(_-b,g-y),S=Math.max(4,Math.ceil(p*h/.5));for(let e=0;e<=S;e++){let t=x+v*p*(e/S);a.push({x:y+Math.cos(t)*h,z:b+Math.sin(t)*h})}}let o=0;i(a[0].x,a[0].z);for(let e=1;e<a.length;e++){let t=a[e-1].x,n=a[e-1].z,r=a[e].x,s=a[e].z,c=Math.hypot(r-t,s-n);for(;o+c>=ah;){let e=(ah-o)/c;t+=(r-t)*e,n+=(s-n)*e,i(t,n),c=Math.hypot(r-t,s-n),o=0}o+=c}this.xs=n,this.zs=r,this.n=n.length,this.length=(this.n-1)*ah,this.yFn=t}at(e,t={}){let n=J(e,0,this.length-1e-4)/ah,r=Math.floor(n),i=n-r,a=Math.min(this.n-1,r+1);t.x=Y(this.xs[r],this.xs[a],i),t.z=Y(this.zs[r],this.zs[a],i);let o=Math.max(0,r-2),s=Math.min(this.n-1,r+3),c=this.xs[s]-this.xs[o],l=this.zs[s]-this.zs[o],u=Math.hypot(c,l)||1;return c/=u,l/=u,t.fx=c,t.fz=l,t.rx=-l,t.rz=c,t.heading=Math.atan2(c,l),t.y=this.yFn?this.yFn(e):0,t.s=e,t}nearest(e,t){let n=0,r=1e9;for(let i=0;i<this.n;i++){let a=(this.xs[i]-e)**2+(this.zs[i]-t)**2;a<r&&(r=a,n=i)}return n*ah}};function sh(e,t=1.5){let n=[];for(let t=0;t<e.length-1;t++)n.push({a:e[t].s1,b:e[t+1].s0,ya:e[t].y,yb:e[t+1].y});let r=r=>{for(let t of e)if(r>=t.s0&&r<=t.s1)return t.y;for(let e of n)if(r>e.a&&r<e.b){let n=(r-e.a)/(e.b-e.a),i=Math.max(e.ya,e.yb)+t,a=e.ya,o=e.yb,s=Math.sqrt(i-a),c=s/(s+Math.sqrt(i-o));return i-(i-(n<c?a:o))*(n<c?(c-n)/c:(n-c)/(1-c))**2}return e[e.length-1].y};return r.hops=n,r.air=e=>{for(let r of n)if(e>r.a&&e<r.b){let n=(e-r.a)/(r.b-r.a),i=Math.max(r.ya,r.yb)+t,a=Math.sqrt(i-r.ya),o=a/(a+Math.sqrt(i-r.yb));return{u:n,vy:n<o?1-n/o:-(n-o)/(1-o)}}return null},r}function ch(){let e=Z.A.top,t=new oh([{x:-97,z:Z.aisleN},{x:-69,z:Z.aisleN,r:9},{x:-53,z:Z.tableZ,r:9},{x:53.5,z:Z.tableZ}]),n=t.nearest(-69,Z.aisleN),r=t.nearest(-53,Z.tableZ)-n,i=[{s0:0,s1:n+r*.02,y:0},{s0:n+r*.26,s1:n+r*.36,y:4.4},{s0:n+r*.6,s1:n+r*.68,y:8.5},{s0:n+r*.95,s1:t.length+10,y:e}];return t.yFn=sh(i,1.7),t.plats=i,t.lockFrom=i[0].s1-4,t.lockTo=i[3].s0+2.5,{P1:t,P2:new oh([{x:50,z:Z.aisleS},{x:-73,z:Z.aisleS,r:12},{x:-73,z:Z.aisleP,r:12},{x:Z.corrX,z:Z.aisleP,r:10},{x:Z.corrX,z:38}]),P3:new oh([{x:Z.corrX,z:38},{x:Z.corrX,z:133}])}}new G;var lh={},uh=class{constructor(e,t=8){let n=bd(.15,1.2);this.items=[];for(let r=0;r<t;r++){let t=new Yr(new no(1,1),new Lr({map:n,color:0xff3a1a,transparent:!0,opacity:0,depthWrite:!1,blending:2,toneMapped:!1}));t.rotation.x=-Math.PI/2,t.visible=!1,t.renderOrder=3,e.add(t);let r=new Yr(new no(1,1),new Lr({map:n,color:0,transparent:!0,opacity:0,depthWrite:!1,toneMapped:!1}));r.rotation.x=-Math.PI/2,r.visible=!1,r.renderOrder=2,e.add(r),this.items.push({m:t,sh:r,used:!1})}this.t=0}begin(e){this.t+=e;for(let e of this.items)e.used=!1;this.k=0}show(e,t,n,r,i=1.9,a=1.9,o=0,s=0,c=1){let l=this.items[this.k++];if(!l)return;l.used=!0;let u=.75+.25*Math.sin(this.t*(10+r*26));l.m.visible=c>0,l.m.position.set(e,t+.05,n),l.m.rotation.z=o,l.m.scale.set(i*(1.25-.25*r),a*(1.25-.25*r),1),l.m.material.opacity=J(r*1.4)*u*.95*c,l.m.material.color.setRGB(3.2,.5+.5*(1-r),.15),l.sh.visible=s>0,l.sh.position.set(e,t+.04,n),l.sh.rotation.z=o,l.sh.scale.set(i*(1.6-.7*s),a*(1.6-.7*s),1),l.sh.material.opacity=s*.7}end(){for(let e of this.items)e.used||(e.m.visible=!1,e.sh.visible=!1)}},dh=class{constructor(e){Object.assign(this,{type:`generic`,sHit:0,lead:30,zone:[.8,.8],kind:`lane`,lanes:[0],aim:`fixed`,lockAt:.75,tele:.85,slow:`first`,slowScale:.28,fail:`squash`,h:1.1,markerSize:[1.9,1.9],marker:!0,failCount:0},e),this.baseLanes=this.lanes.slice()}roll(e){this.aim===`random`&&(this.lanes=this.pickLanes(e.int(-1,1),e)),this.rolled=!0}pickLanes(e){return[e]}reset(e,t){this.passed=e>this.sHit+this.zone[1],this.active=!1,this.shown=!1,this.locked=this.aim!==`player`,this.impacted=this.passed,this.aim===`player`&&(this.lanes=[]),this.onReset?.(t,this.passed)}blocks(e){for(let t of this.lanes)if(Math.abs(e-t*Z.lane)<1)return!0;return!1}hits(e){return this.kind===`lane`?this.blocks(e.x):this.kind===`low`?e.y<this.h&&(this.lanes.length===3||this.blocks(e.x)):this.kind===`high`&&!e.sliding&&(this.lanes.length===3||this.blocks(e.x))}inDanger(e){return this.kind===`lane`?this.lanes.includes(e.lane):this.kind===`low`?!e.air&&(this.lanes.length===3||this.lanes.includes(e.lane)):this.kind===`high`&&!e.sliding&&(this.lanes.length===3||this.lanes.includes(e.lane))}hintDirs(e){if(this.kind===`low`)return[`up`];if(this.kind===`high`)return[`down`];let t=[];return e.lane>-1&&!this.lanes.includes(e.lane-1)&&t.push(`left`),e.lane<1&&!this.lanes.includes(e.lane+1)&&t.push(`right`),t.length||t.push(e.lane<=0?`right`:`left`),t}wantsSlow(e){return this.slow===!0||this.slow===`first`&&!e.seen[this.type]||this.failCount>0}update(e,t,n,r){let i=(this.sHit-e)/r.speed,a=n.player;if(e<this.sHit-this.lead||e>this.sHit+(this.linger??60))return this.active&&(this.active=!1,this.onHide?.(n)),null;if(this.active||(this.active=!0,this.onShow?.(n,r)),!this.locked&&i<=this.lockAt&&(this.locked=!0,this.lanes=this.pickLanes(a.lane,n.rng),this.onLock?.(n,r)),this.anim?.(i,t,n,r),!this.impacted&&i<=0&&(this.impacted=!0,this.onImpact?.(n,r)),this.passed)return null;if(e>=this.sHit-this.zone[0]-1.2&&e<=this.sHit+this.zone[1]+.8&&this.kind===`high`&&a.sliding&&(a.hold=!0),e>=this.sHit-this.zone[0]&&e<=this.sHit+this.zone[1]){if(this.locked&&this.hits(a))return this.failCount++,n.fail(this.fail,{hazard:this}),null}else if(e>this.sHit+this.zone[1])return this.passed=!0,n.seen[this.type]=!0,this.onPass?.(n,r),null;if(!this.locked)return null;if(this.marker&&i<this.tele+.25&&i>-.1){let e=J(1-i/(this.tele+.25)),t=r.path.at(this.sHit,lh);if(this.lanes.length===3&&this.kind!==`lane`)n.markers.show(t.x,t.y,t.z,e,Z.lane*3.2,1.6,-t.heading,this.shadow?e:0,this.glow??1);else for(let r of this.lanes)n.markers.show(t.x+t.rx*r*Z.lane,t.y,t.z+t.rz*r*Z.lane,e,this.markerSize[0],this.markerSize[1],-t.heading,this.shadow?e:0,this.glow??1)}return i<this.tele&&i>0?{blocked:this.kind===`lane`?this.lanes:null,danger:this.inDanger(a),need:this.kind===`lane`?`lane`:this.kind===`low`?`up`:`down`,slow:this.wantsSlow(n)?this.slowScale:1}:null}},fh=class extends dh{constructor(e,t){super({type:`knife`,aim:`player`,flight:.72,lockAt:.72,tele:.72,zone:[.7,.9],fail:`pin`,count:1,markerSize:[1.7,2.4],...t}),this.lockAt=this.flight,this.tele=this.flight,this.knives=[];for(let t=0;t<this.count;t++){let t=new tf;Nf(t,{len:3.2,handle:1.6});let n=t.mesh(Hd);n.visible=!1,n.rotation.order=`YZX`,e.scene.add(n),this.knives.push({m:n,from:new G,to:new G,psi:0})}this.source=t.source}pickLanes(e,t){return this.count===1?[e]:[e,e===0?t()<.5?-1:1:-e]}onReset(e,t){for(let e of this.knives)e.m.visible=!1;this.stuckT=0}onLock(e,t){let n=t.path.at(this.sHit,lh),r=this.source();this.lanes.forEach((e,t)=>{let i=this.knives[t];i.from.copy(r),i.to.set(n.x+n.rx*e*Z.lane,n.y,n.z+n.rz*e*Z.lane);let a=i.to.x-i.from.x,o=i.to.z-i.from.z;i.psi=Math.atan2(-o,a),i.m.visible=!0}),e.audio?.sfx(`throw`)}anim(e,t,n){if(!this.locked)return;let r=J(1-e/this.flight),i=3.2;for(let t=0;t<this.lanes.length;t++){let n=this.knives[t],a;if(e>0){a=-1-qu*2*(1-r)+t*.4*(1-r);let e=Y(n.from.x,n.to.x,r),o=Y(n.from.z,n.to.z,r),s=Y(n.from.y,n.to.y,r)+Math.sin(r*Math.PI)*1.2,c=Math.cos(n.psi),l=-Math.sin(n.psi);n.m.position.set(e-c*Math.cos(a)*i*.5*r,s-Math.sin(a)*i*.5*r+0,o-l*Math.cos(a)*i*.5*r)}else{let t=-e;a=-1+.3*Math.exp(-5*t)*Math.sin(t*46);let r=Math.cos(n.psi),o=-Math.sin(n.psi),s=i*.86;n.m.position.set(n.to.x-r*Math.cos(a)*s,n.to.y-Math.sin(a)*s-.05,n.to.z-o*Math.cos(a)*s)}n.m.rotation.set(e>0?0:.7,n.psi,a)}}onImpact(e){for(let t=0;t<this.lanes.length;t++){let n=this.knives[t];e.fx.sparks(n.to.x,n.to.y+.1,n.to.z,9),e.fx.ring(n.to.x,n.to.y,n.to.z,2.4,[1,.95,.8],.6)}e.director.shake(.28),e.audio?.sfx(`thunk`)}onHide(){for(let e of this.knives)e.m.visible=!1}},ph=class extends dh{constructor(e,t){super({type:t.kind===`low`?`hurdle`:`duck`,lanes:[-1,0,1],tele:t.kind===`low`?.42:.52,zone:[.5,.5],marker:!1,fail:t.kind===`low`?`trip`:`bonk`,...t}),this.mesh=t.mesh,e.scene.add(this.mesh)}},{C:mh}=af,hh={};new G;var gh=e=>{let t=new tf;e(t);let n=t.mesh(Hd);return n.castShadow=!0,n},_h=(e,t=.8)=>gh(n=>{n.add(X.cyl(e,e,t,16),{rot:[0,0,Math.PI/2],color:1776414,rough:.7}),n.add(X.cyl(e*.55,e*.55,t*1.08,10),{rot:[0,0,Math.PI/2],color:0xb9bdc1,rough:.3,metal:1});for(let r=0;r<3;r++)n.add(X.box(t*1.1,e*1.5,e*.16),{rot:[r*Math.PI/3,0,0],color:9278617,rough:.4,metal:1})});function vh(e){let t=new Sn,n=[],r=(e,r,i)=>{for(let[a,o]of e){let e=_h(r,i);e.position.set(a,r,o),t.add(e),n.push({m:e,r})}};return e===`A`?(t.add(gh(e=>{let t=2.625;for(let n of[-1,1])for(let r of[-1,1])e.add(X.cyl(.26,.26,10.8,8),{pos:[n*t,7.5,r*5],color:mh.steel,rough:.25,metal:1}),e.add(X.box(.5,1.1,.9),{pos:[n*t,2.3,r*5],color:9278617,rough:.35,metal:1});for(let t of[3,12.4]){e.add(X.rbox(6.4,.3,11.2,.12,1),{pos:[0,t,0],color:0xc3c9cd,rough:.3,metal:1});for(let n of[-1,1])e.add(X.box(.2,.9,11.2),{pos:[n*3.2,t+.45,0],color:0xaeb5ba,rough:.3,metal:1});for(let n of[-1,1])e.add(X.box(6.4,.9,.2),{pos:[0,t+.45,n*5.6],color:0xaeb5ba,rough:.3,metal:1})}e.add(X.capsule(.28,5.2,8,3),{pos:[0,14.4,5.9],rot:[0,0,Math.PI/2],color:mh.steel,rough:.2,metal:1});for(let t of[-1,1])e.add(X.cyl(.2,.2,2.2,6),{pos:[t*2.7,13.5,5.75],rot:[.3,0,0],color:mh.steel,rough:.25,metal:1});Af(e,-1.4,12.75,-2.8,9,1.8),Af(e,1.5,12.75,-3,6,1.8),Tf(e,.4,12.75,1.6,{r:2.1,h:2.8,lid:!0,color:mh.copper,seg:16}),Cf(e,0,3.3,-1.2,{w:5.2,h:3.2,d:6});for(let t=0;t<5;t++)lf(e,-1.4+t%3*1.3,6.2,-2.2+Math.floor(t/3)*1.6,1.1);Sf(e,0,3.3,3.6,{s:.6,ry:1.5})})),r([[-2.625,-5],[2.625,-5],[-2.625,5],[2.625,5]],1.15,.8),t.userData={len:12.5,half:2.625}):e===`truck`?(t.add(gh(e=>{e.push([0,1.3,.6],[-.42,0,0]);for(let t of[-1,1])e.add(X.cyl(.2,.2,15,8),{pos:[t*1.9,7.2,0],color:0xb22a20,rough:.4,metal:.5});for(let t=0;t<4;t++)e.add(X.box(3.8,.3,.25),{pos:[0,2.5+t*3.3,0],color:0xb22a20,rough:.4,metal:.5});e.add(X.box(4.6,.25,3.4),{pos:[0,.2,-1.6],color:9278617,rough:.4,metal:1}),e.add(X.capsule(.3,3.2,8,3),{pos:[0,14.6,.4],rot:[0,0,Math.PI/2],color:1776414,rough:.6});for(let t=0;t<3;t++)e.push([0,.6+t*3.2,-1.9],[Math.PI/2*0,0,0]),e.add(X.sphere(1,12,9),{pos:[t%2?.25:-.25,1.5,0],scale:[2.5,1.6,1.9],color:t===1?0xd2bf95:0xd9c7a0,rough:.9,ao:.3}),e.pop();e.pop()})),r([[-.875,0],[.875,0]],1.45,.75),t.userData={len:5,half:.875}):(t.add(gh(e=>{e.add(X.rbox(9.6,.5,13,.2,1),{pos:[0,9.4,0],color:0xf3efe6,rough:.8});for(let t of[-4.8,4.8])e.add(X.box(.12,7.6,13),{pos:[t,5.5,0],color:0xb8261b,color2:0xd23a2c,rough:.85}),e.add(X.box(.14,.5,13),{pos:[t,1.72,0],color:0xf3efe6,rough:.8});for(let t of[-6.5,6.5])e.add(X.box(9.6,1.6,.12),{pos:[0,8.5,t],color:0xb8261b,rough:.85}),e.add(X.box(9.6,.35,.14),{pos:[0,7.65,t],color:0xf3efe6,rough:.8});for(let t of[-6.2,6.2])e.add(X.box(9.2,.5,.3),{pos:[0,1.6,t],color:0xe9b21c,rough:.5});for(let t=0;t<5;t++)Af(e,-3.2+t*1.6,1.75,t%2?-2:2.5,4+t%3,1.5);e.add(X.box(9.2,.4,12.4),{pos:[0,1.5,0],color:2829102,rough:.6});for(let t=0;t<3;t++)e.add(X.cyl(3-t*.8,3-t*.8,1.7,22),{pos:[0,10.6+t*1.8,-1.5],color:0xfaf3e6,rough:.5}),e.add(X.torus(3-t*.8,.22,6,22),{pos:[0,11.45+t*1.8,-1.5],rot:[Math.PI/2,0,0],color:0xe8607a,rough:.4});e.add(X.sphere(.5,10,8),{pos:[0,16.2,-1.5],color:0xc4161c,rough:.2}),Af(e,-2.6,9.65,4,7,1.7),Af(e,2.4,9.65,4.2,5,1.7);for(let t=0;t<4;t++)vf(e,-3.4+t*.9,9.65,-5.4,{h:4.2,color:t%2?mh.wine:mh.glassG})})),r([[-4.4,-5.6],[4.4,-5.6],[-4.4,5.6],[4.4,5.6]],.75,.6),t.userData={len:14,half:4.4}),t.userData.wheels=n,t}var yh=class extends dh{constructor(e,t){let n=t.variant||`A`;super({type:`cart`+n,variant:n,kind:n===`low`?`high`:`lane`,aim:n===`low`?`fixed`:`player`,lanes:[-1,0,1],lockAt:1.05,tele:n===`low`?.5:.8,lead:84,vCart:10,fail:`flat`,marker:n!==`low`,markerSize:[1.6,3.2],linger:80,...t}),this.g=vh(n),this.g.visible=!1,e.scene.add(this.g);let r=this.g.userData;this.zone=[.8,.6+r.len*13.5/(13.5+this.vCart)],this.center=0,this.centerFrom=0,this.lockTti=0,this.rattle=Math.random()*10}pickLanes(e,t){let n=this.g.userData;if(this.variant===`A`){let r=e===0?t()<.5?-1:1:-e;return this.target=e*Z.lane+r*n.half,[e]}if(this.variant===`truck`){let n=e===0?t()<.5?-1:1:0;return this.target=(e+n)*.5*Z.lane,[e,n]}return[-1,0,1]}onReset(){this.g.visible=!1,this.center=0,this.centerFrom=0,this.target=0,this.crashed=!1}onShow(){this.g.visible=!0}onHide(){this.g.visible=!1}onLock(){this.centerFrom=this.center,this.lockTti=this.lockAt}anim(e,t,n,r){let i=this.g.userData,a=r.path,o=this.sHit+this.vCart*e+0;this.center=!this.locked||this.variant===`low`?this.variant===`low`?0:Math.sin(e*2.2+this.rattle)*1.2:Y(this.centerFrom,this.target,Qu.inOutCubic(J((this.lockTti-e)/.36))),this.stopAt!==void 0&&o<this.stopAt&&(o=this.stopAt,this.crashed||(this.crashed=!0,this.onCrash?.(n,this)));let s=a.at(Math.max(0,o),hh),c=+!this.crashed;if(this.g.position.set(s.x+s.rx*this.center,s.y+Math.abs(td(e*21+this.rattle))*.07*c,s.z+s.rz*this.center),this.g.rotation.set(td(e*17+this.rattle)*.012*c,s.heading+Math.PI+(this.locked?(this.target-this.center)*-.06:0),td(e*13+3+this.rattle)*.02*c+(this.crashed?.06:0)),!this.crashed)for(let e of i.wheels)e.m.rotation.x=-+o/e.r;c&&e<1.2&&e>-.6&&Math.random()<.3&&n.fx.dust(this.g.position.x+(Math.random()-.5)*i.half*2,s.y,this.g.position.z,1,1.5,.6)}onImpact(e){e.director.shake(.22),e.audio?.sfx(`cartPass`)}},bh=class extends dh{constructor(e,t){super({type:`fall`,item:`tomato`,aim:`random`,fallT:.62,teeter:.75,tele:.8,zone:[.75,.75],shadow:!0,fail:`splat`,edgeLat:-7.6,edgeY:13.2,...t}),this.type=`fall-`+this.item,this.lead=34;let n=this.item;this.mesh=gh(e=>{if(n===`tomato`)lf(e,0,-.42,0,1.25,!0);else if(n===`garlic`)df(e,0,-.3,0,1.4);else if(n===`onion`)ff(e,0,-.46,0,1.2);else if(n===`crate`){Cf(e,0,-1.6,0,{w:4.4,h:3.2,d:5.2,color:mh.woodLight});for(let t=0;t<6;t++)Hf(e,-1.3+t%3*1.3,1,-1+Math.floor(t/3)*1.8,1.2);Uf(e,0,1.3,0,1.2)}}),this.mesh.visible=!1,e.scene.add(this.mesh),n===`crate`&&(this.markerSize=[3.6,3.4],this.fail=`flat`),this.rest=gh(e=>{if(n===`tomato`){e.add(X.sphere(1,12,6),{scale:[1.5,.07,1.3],color:0xc4201a,rough:.25}),e.add(X.sphere(.5,8,6),{pos:[.2,.08,.1],scale:[1,.5,1],color:0xd4271c,rough:.25});for(let t=0;t<5;t++)e.add(X.sphere(.2,6,4),{pos:[Math.cos(t*1.4)*1.5,.03,Math.sin(t*1.4)*1.3],scale:[1.3,.2,1],color:0xc4201a,rough:.25})}else if(n===`crate`){for(let t=0;t<5;t++)e.add(X.box(4.2,.2,.9),{pos:[(t-2)*.5,.12+t*.05,(t-2)*.9],rot:[0,t*.7,t%2?.1:-.06],color:t%2?mh.woodLight:mh.wood,rough:.75});for(let t=0;t<7;t++)Hf(e,Math.cos(t*.9)*(1+t*.3),.05,Math.sin(t*.9)*(1+t*.28),1.1);Uf(e,.6,.05,-.8,1.2),Wf(e,0,.03,0,3.2)}else df(e,0,0,0,1.3)}),this.rest.visible=!1,this.rest.castShadow=!1,e.scene.add(this.rest),this.from=new G,this.to=new G}pickLanes(e,t){if(this.item===`crate`){let n=this.aim===`player`?e===0?t()<.5?-1:1:0:null;return n===null?t()<.5?[-1,0]:[0,1]:[e,n]}return[e]}place(e){let t=e.path.at(this.sHit,hh),n=0;for(let e of this.lanes)n+=e;n=n/this.lanes.length*Z.lane,this.to.set(t.x+t.rx*n,t.y,t.z+t.rz*n),this.from.set(t.x+t.rx*this.edgeLat,t.y+this.edgeY,t.z+t.rz*this.edgeLat),this.heading=t.heading}onReset(e,t){this.mesh.visible=!1,this.rest.visible=!1,this.placed=!1}onShow(e,t){this.locked&&(this.place(t),this.placed=!0),this.mesh.visible=this.locked}onLock(e,t){this.place(t),this.placed=!0,this.mesh.visible=!0}onHide(){this.mesh.visible=!1}anim(e,t,n){if(!this.placed)return;let r=this.mesh,i=this.item===`crate`,a=i?1.6:this.item===`garlic`?.42:.5;if(e>this.fallT){let t=J(1-(e-this.fallT)/this.teeter),n=Math.sin(e*26)*.2*t*t;r.position.set(this.from.x,this.from.y+a,this.from.z),r.rotation.set(n,this.heading,n*.6+t*(i?.35:.1))}else if(e>0){let t=1-e/this.fallT;r.position.set(Y(this.from.x,this.to.x,Qu.outQuad(t)),Y(this.from.y,0,t*t)+a,Y(this.from.z,this.to.z,Qu.outQuad(t))),r.rotation.set(t*(i?2.4:7),this.heading+t*2,t*(i?1.3:4))}}onImpact(e){let t=this.to;this.mesh.visible=!1,this.rest.visible=!0,this.rest.position.set(t.x,t.y,t.z),this.rest.rotation.y=this.heading+.5,this.item===`tomato`?(e.fx.chunks(t.x,.4,t.z,14,[.75,.06,.03],7,.4),e.fx.ring(t.x,0,t.z,3,[.9,.2,.1],.6),e.audio?.sfx(`splat`),e.director.shake(.15)):this.item===`crate`?(e.fx.flour(t.x,.5,t.z,26,4.5),e.fx.chunks(t.x,.8,t.z,16,[.85,.7,.35],9,.45),e.fx.ring(t.x,0,t.z,6,[1,1,.95],.7),e.director.shake(.55),e.audio?.sfx(`crash`)):(e.fx.dust(t.x,0,t.z,5,3),e.audio?.sfx(`thud`),this.rest.position.x+=1)}},xh=class extends dh{constructor(e,t){super({type:`roll`,kind:`low`,lanes:[-1,0,1],aim:`fixed`,tele:.42,zone:[.5,.5],h:.85,fail:`trip`,marker:!1,vRoll:6.5,lead:42,edgeLat:-7.6,...t}),this.mesh=gh(e=>Pf(e,{len:5.6,r:.5})),this.mesh.visible=!1,e.scene.add(this.mesh)}onReset(){this.mesh.visible=!1,this.landed=!1}onShow(){this.mesh.visible=!0}onHide(){this.mesh.visible=!1}anim(e,t,n,r){let i=1.25,a=.45,o=this.mesh,s=this.sHit+this.vRoll*i;if(e>i){let t=r.path.at(s,hh),n=J(1-(e-i)/a),c=J(1-(e-i-a)/.5);e>1.7?(o.position.set(t.x+t.rx*this.edgeLat,13.5,t.z+t.rz*this.edgeLat),o.rotation.set(0,t.heading+Math.PI/2+Math.sin(e*20)*.12*c,0)):(o.position.set(t.x+t.rx*Y(this.edgeLat,0,Qu.outQuad(n)),Y(13.5,.5,n*n),t.z+t.rz*Y(this.edgeLat,0,Qu.outQuad(n))),o.rotation.set(n*5,t.heading+Math.PI/2*(1-n)+n*0,0))}else{if(!this.landed){this.landed=!0;let e=r.path.at(s,hh);n.fx.dust(e.x,0,e.z,6,4),n.audio?.sfx(`thud`),n.director.shake(.18)}let t=this.sHit+this.vRoll*e,i=r.path.at(t,hh),a=Math.abs(Math.sin(Math.max(0,e-.8)*16))*Math.max(0,e-.8)*2.2;o.position.set(i.x,.5+a,i.z),o.rotation.set(-(t/.5),i.heading,0,`YXZ`)}}},Sh=class extends dh{constructor(e,t){super({type:`chair`,aim:`random`,fallT:.55,tele:.75,zone:[.9,.9],fail:`flat`,shadow:!0,markerSize:[4.2,2.6],lead:40,...t}),this.pivot=new Sn,this.pivot.rotation.order=`YXZ`;let n=gh(e=>qf(e,0,0,0,{h:6.2,r:1.9}));this.pivot.add(n),this.pivot.visible=!1,e.scene.add(this.pivot),this.side=1}pickLanes(e,t){return this.side=t()<.5?-1:1,[this.side,0]}roll(e){this.lanes=this.pickLanes(0,e)}place(e){let t=e.path.at(this.sHit,hh);this.pivot.position.set(t.x+t.rx*this.side*5.1,t.y,t.z+t.rz*this.side*5.1),this.heading=t.heading,this.base={x:t.x+t.rx*this.side*.9,z:t.z+t.rz*this.side*.9}}onReset(){this.pivot.visible=!1,this.placed=!1}onShow(e,t){this.place(t),this.placed=!0,this.pivot.visible=!0}onHide(){this.pivot.visible=!1}anim(e){if(!this.placed)return;let t=e>this.fallT?Math.sin(e*24)*.07*J(1-(e-this.fallT)/.5):0,n=e>this.fallT?0:e>0?Qu.inQuad(1-e/this.fallT):1,r=e<0?Math.exp(e*9)*Math.abs(Math.sin(e*22))*.16:0;this.pivot.rotation.set(0,this.heading,-this.side*(Math.PI/2*n-r+t))}onImpact(e){let t=this.base;e.fx.dust(t.x,0,t.z,8,5),e.fx.ring(t.x,0,t.z,4.5),e.director.shake(.4),e.audio?.sfx(`clatter`)}},Ch=class extends dh{constructor(e,t){super({type:`pan`,aim:`player`,lockAt:.6,tele:.6,zone:[.95,.95],fail:`flat`,shadow:!0,markerSize:[2.5,2.5],lead:26,linger:14,...t}),this.who=t.who,this.pan=this.who.pan,this.H=new G}pickLanes(e){return[e]}onReset(){this.who.swing=null}onLock(e,t){let n=t.path.at(this.sHit,hh),r=this.lanes[0];this.H.set(n.x+n.rx*r*Z.lane,n.y+.3,n.z+n.rz*r*Z.lane),e.audio?.sfx(`whoosh`)}anim(e){if(!this.locked){e<1.3&&(this.who.swing={k:0,raise:Ju(1-(e-this.lockAt)/.7),H:null});return}let t,n=1;e>.14?(t=0,n=1+.5*Qu.outCubic(1-(e-.14)/.46)):e>0?t=Qu.inCubic(1-e/.14):e>-.16?t=1:(t=1-Qu.inOutQuad(J((-e-.16)/.4)),n=1-.6*(1-t)),this.who.swing=e<-.6?null:{k:t,raise:n,H:this.H}}onImpact(e){let t=this.H;e.fx.ring(t.x,0,t.z,5.5,[1,.95,.85],.8),e.fx.dust(t.x,0,t.z,9,6,.9),e.fx.sparks(t.x,.2,t.z,8),e.director.shake(.5),e.director.punch(2.5),e.audio?.sfx(`clang`),navigator.vibrate?.(25)}},wh=new G,Th=new G;function Eh(e,t,n=1){let r=e.root,i=t.x-r.position.x,a=t.z-r.position.z,o=r.rotation.y,s=Math.sin(o),c=Math.cos(o),l=i*s+a*c,u=i*c-a*s,d=Math.hypot(l,u)+.01,f=J(Math.atan2(u,Math.max(.5,l)),-1.2,1.2)*n,p=(e.HIP+9+3)*e.opt.scale,m=J(Math.atan2(p-t.y,d),-.3,1.2)*n,h=e.pose;return h.headY+=f*.6,h.twist+=f*.3,h.headP+=m*.6,h.bend+=m*.22,h.lookY-=m*.3,m}var Dh=class{constructor(e){this.game=e;let t=this.h=e.cast.chef();t.root.position.set(Z.chef.x,0,Z.chef.z),t.root.rotation.y=-Math.PI/2,e.scene.add(t.root);let n=new tf;Nf(n,{len:3.2,handle:1.6}),this.knife=n.mesh(Hd),this.knife.castShadow=!0,t.hold(-1,this.knife,[.75,-1.5,.55],[0,0,0]),this.t=0,this.mode=`rage`,this.knives=[],this.sayT=1.2,this.hand=new G(Z.chef.x-5,24,Z.chef.z),this.script=null,this.lines=[`MALEDETTO!`,`VIENI QUI!`,`IL MIO FORMAGGIO!`,`TI PRENDO!`,`FERMATI!`],this.li=0}source(){return this.hand.clone()}headPos(e){return this.h.headPos(e)}update(e,t,n){this.t+=e;let r=this.h,i=r.pose,a=this.t,o=this.game,s=o.mouse.root.position;if(Um.stand(i,a),this.script){this.script(i,a,e),r.apply(),this.ik?r.reach(1,this.ik,Th.set(r.root.position.x,30,r.root.position.z+12)):r.ikOff(1),this.knife.visible=!1,r.handPos(-1,this.hand);return}r.ikOff(1);let c=J(1-(Math.hypot(s.x-r.root.position.x,s.z-r.root.position.z)-12)/70);Eh(r,s,1),Um.shout(i,a,+(this.mode===`rage`)),i.bend+=.1,i.y-=.3+.2*Math.abs(Math.sin(a*9)),i.aLp=2+.3*Math.sin(a*15),i.aLa=.55,i.aLe=1.6+.25*Math.sin(a*15+1),i.aLt=-.2;let l=-9,u=!1;for(let e of this.knives){if(!e.active&&n<e.sHit-e.lead)continue;let r=e.flight-(e.sHit-n)/t;if(r>-.62&&r<.7){l=r,u=!0;break}}i.aRp=.9+.2*Math.sin(a*7),i.aRa=.35,i.aRe=1.3,i.aRt=0;let d=!0;if(u){if(l<0){let e=Qu.outCubic((l+.62)/.62);i.aRp=Y(.9,3.25,e),i.aRe=Y(1.3,1.95,e),i.aRa=Y(.35,.2,e),i.twist+=-.55*e,i.lean-=.14*e,i.turn-=.25*e}else if(l<.15){let e=l/.15,t=Qu.outQuad(e);i.aRp=Y(3.25,.85,t),i.aRe=Y(1.95,.12,t),i.twist+=Y(-.55,.5,t),i.bend+=.32*t,i.turn+=Y(-.25,.25,t),d=!1}else{let e=Ju((l-.15)/.55);i.aRp=Y(.85,.9,e),i.aRe=Y(.12,1.3,e),i.twist+=.5*(1-e),i.bend+=.32*(1-e),i.turn+=.25*(1-e),d=e>.75}}if(this.knife.visible=d,r.apply(),r.handPos(-1,this.hand),this.sayT-=e,this.sayT<0&&c>.05&&this.mode===`rage`&&o.state===`play`&&n>0){this.sayT=2.3+Math.random()*1.2;let e=r.headPos(wh);o.say(this.lines[this.li++%this.lines.length],e.x-3,e.y+7,e.z,{life:1.1,size:.75+c*.35}),o.audio?.voice(`chef`,this.lines[(this.li-1)%this.lines.length])}}},Oh=class{constructor(e,t,n,r,i=`stir`){this.game=e;let a=this.h=e.cast[t]();if(a.root.position.set(n,0,r),a.root.rotation.y=Math.PI,e.scene.add(a.root),this.t=Math.random()*10,this.style=i,this.seen=0,this.said=!1,this.base=Math.PI,i===`stir`){let e=new tf;jf(e,0,0,0,{s:1.4});let t=e.mesh(Hd);a.hold(-1,t,[0,-1.7,.9],[.25,0,0])}this.lines=[`MAMMA MIA!`,`UN TOPO!`,`AIUTO!`,`CHE SCHIFO!`]}update(e){this.t+=e;let t=this.h,n=t.pose,r=this.t,i=this.game,a=i.mouse.root.position,o=Math.hypot(a.x-t.root.position.x,a.z-t.root.position.z);if(t.root.visible=o<78,!t.root.visible)return;let s=o<34;if(this.seen=Xu(this.seen,+!!s,6,e),Um.stand(n,r),this.style===`stir`)n.aRp=1.05+.12*Math.sin(r*5),n.aRa=.25+.14*Math.cos(r*5),n.aRe=1,n.aLp=.5,n.aLe=.9,n.bend=.2;else{let e=Math.max(0,Math.sin(r*3.2));n.aRp=.9+.5*e*e,n.aRe=1.2-.4*e,n.aLp=.9+.5*e*e,n.aLe=1.2-.4*e,n.bend=.15-.1*e,n.aLa=.1,n.aRa=.1}let c=this.seen;if(c>.01){let e=a.x-t.root.position.x,i=a.z-t.root.position.z,o=Math.atan2(e,i)-this.base;o=Math.atan2(Math.sin(o),Math.cos(o)),n.turn+=J(o,-2.4,2.4)*.55*c,n.twist+=J(o,-1.2,1.2)*.3*c,n.headY+=J(o,-1,1)*.5*c,n.headP+=.5*c,n.bend+=.12*c,n.mouth=Y(n.mouth,.9,c),n.eye=Y(1,1.4,c),n.brow=-.6*c,n.aLp=Y(n.aLp,2.6,c),n.aLa=Y(n.aLa,.6,c),n.aLe=Y(n.aLe,.6,c),n.y+=.5*c*Math.abs(Math.sin(r*12))}if(s&&!this.said&&i.state===`play`){this.said=!0;let e=t.headPos(wh),n=this.lines[Math.random()*this.lines.length|0];i.say(n,e.x,e.y+3,e.z,{life:1,size:.7,kind:`shout`}),i.audio?.voice(`cook`,n)}!s&&o>60&&(this.said=!1),t.apply()}},kh=class{constructor(e,t,n,r){this.game=e;let i=this.h=e.cast.waiterA();i.root.position.set(t,0,n),i.root.rotation.y=r,this.base=r,e.scene.add(i.root),this.t=0,this.push=0,this.said=0}shove(){this.push=1}update(e){this.t+=e;let t=this.h,n=t.pose,r=this.game.mouse.root.position,i=Math.hypot(r.x-t.root.position.x,r.z-t.root.position.z);if(t.root.visible=i<130,!t.root.visible)return;Um.stand(n,this.t),this.push=Math.max(0,this.push-e*1.7);let a=Math.sin(J(this.push)*Math.PI);n.bend=.2+.5*a,n.lean=.25*a,n.aLp=1.2+.5*a,n.aRp=1.2+.5*a,n.aLe=1.2-a,n.aRe=1.2-a,n.lLp=.5*a,n.lRp=-.4*a,n.lRk=.3*a,Eh(t,r,.6),Um.shout(n,this.t,.8),t.apply()}},Ah=class{constructor(e,t=`cookB`){this.game=e;let n=this.h=e.cast[t]();n.root.visible=!1,e.scene.add(n.root),this.t=0}place(e,t,n){this.h.root.position.set(e,0,t),this.h.root.rotation.y=n,this.x0=e,this.z0=t,this.heading=n}update(e,t,n){let r=this.h,i=r.pose;if(this.t+=e,r.root.visible=n,!n)return;Um.stand(i,this.t);let a=J(1-(t-.55)/.4),o=Math.sin(a*Math.PI),s=Qu.outCubic(a)*3.4;r.root.position.set(this.x0-Math.sin(this.heading)*s,o*2.2,this.z0-Math.cos(this.heading)*s),i.lLp=.5*o,i.lLk=1.2*o,i.lRp=.9*o,i.lRk=1.5*o,i.aLp=2.4*a,i.aRp=2.4*a,i.aLa=.7*a,i.aRa=.7*a,i.aLe=.5,i.aRe=.5,i.lean=-.25*o,i.bend=-.1*a,i.mouth=a,i.eye=1+.4*a,i.brow=-.6*a,Eh(r,this.game.mouse.root.position,a*.8),r.apply()}},jh=class{constructor(e,t,n){this.game=e,this.side=n;let r=this.h=e.cast[t]();e.scene.add(r.root),this.pan=new Sn;let i=new tf;Df(i,0,0,0,{r:1.35,color:2500138,metal:.7,rough:.4});let a=i.mesh(Hd);a.castShadow=!0,this.pan.add(a),this.pan.visible=!1,e.scene.add(this.pan),this.t=Math.random()*5,this.s=0,this.lat=n*4,this.mode=`idle`,this.swing=null,this.phase=Math.random()*6,this.script=null,this.back=9.4+ +(n>0),this._sh=new G,this._pan=new G,this._hand=new G,this._pole=new G}startChase(e,t,n){this.mode=`chase`,this.path=e,this.s=t,this.lat=n,this.pan.visible=!0}update(e,t){this.t+=e;let n=this.h,r=n.pose;this.game;let i=this.t;if(Um.stand(r,i),this.script){this.script(r,i,e,this),n.apply(),this.post?.(n,i);return}if(this.mode!==`chase`){n.apply();return}this.s=Xu(this.s,t-this.back,3.2,e),this.lat=Xu(this.lat,this.side*3.95,3,e);let a=this.path.at(Math.max(0,this.s),{});n.root.position.set(a.x+a.rx*this.lat,0,a.z+a.rz*this.lat),n.root.rotation.y=a.heading-this.side*.12,this.phase+=e*10.5,Um.run(r,this.phase,.9);let o=this.swing,s=o?o.k:0;r.bend=.3+.95*s,r.lean=.22+.42*s,r.y-=2.4*s+.6,r.headP=-.2+.35*s,r.brow=1,r.mouth=.6+.3*Math.sin(i*13),r.eye=1.1,r.twist+=this.side*.25*s,r.gripL=1,r.gripR=1,n.apply();let c=-this.side,l=n.j.arms[c>0?0:1];l.sh.updateWorldMatrix(!0,!1);let u=this._sh.setFromMatrixPosition(l.sh.matrixWorld),d=o?o.raise:.6,f=wh.set(u.x-a.rx*this.side*1.2+a.fx*2.5,u.y+2.5+3.2*d,u.z-a.rz*this.side*1.2+a.fz*2.5),p=this._pan.copy(f);o&&o.H&&p.lerp(o.H,s);let m=Th.copy(u).sub(p);m.y=Math.max(m.y,1.5)*Y(.35,.55,s),m.normalize(),this.pan.position.copy(p);let h=Math.atan2(-m.z,m.x),g=Math.asin(J(m.y,-1,1));this.pan.rotation.set(0,h,g,`YZX`);let _=this._hand.copy(p).addScaledVector(m,4.3);this._pole.set(u.x-a.rx*this.side*6,u.y+2,u.z-a.rz*this.side*6),n.reach(c,_,this._pole)}};function Mh(e){return{update(e,t){}}}function Nh(e,t){return{}}var{C:Ph}=af,Fh=(e,t,n)=>new G(e,t,n),Ih=e=>{let t=new tf;e(t);let n=t.mesh(Hd);return n.castShadow=!0,n};function Lh(e){let{P1:t,P2:n,P3:r}=ch(),i=e.scene,a=e.pickups,o=13.5,s=[],c=Z.A.top,l=new Dh(e),u=[new Oh(e,`cookA`,-32,-64.5,`stir`),new Oh(e,`cookB`,4,-64.5,`toss`),new Oh(e,`cookC`,41,-64.5,`stir`)],d=Mh(e),f=e.cast.cookC();f.root.position.set(-108.5,0,-57.2),f.root.rotation.y=2.1,i.add(f.root);let p=new kh(e,-60,-18,Math.PI/2),m=new Ah(e,`cookB`),h=new jh(e,`handA`,1),g=new jh(e,`handB`,-1),_=Ih(e=>Pf(e,{len:5,r:.5}));h.h.hold(1,_,[-3,-1.5,.55],[0,0,0]);{let e=new tf,n={},r=t.plats[1],a=t.plats[2];t.at((r.s0+r.s1)/2,n),Cf(e,n.x,0,n.z,{w:6.5,h:4.4,d:7.5,ry:n.heading+.2,open:!1}),t.at((a.s0+a.s1)/2,n),qf(e,n.x,0,n.z,{h:8.5,r:2.5,ry:.4}),Cf(e,-101.2,0,-63.4,{w:7,h:4.5,d:7,ry:.25,open:!1}),Rf(e,-103.2,4.5,-65.2,{r:1.7,h:1.2}),Rf(e,-103.1,5.7,-65.1,{r:1.45,h:1,cut:!0}),i.add(e.mesh(Hd))}let v=Fh(-100,4.5,-62.2),y=Fh(-100.9,4.5,-63.1),b=Ih(e=>{e.push([0,0,0],[0,.6,0],.5),zf(e,{len:1.5,w:1.25,h:.9}),e.pop()});b.position.copy(y),i.add(b);let x=new Sn,S=2.5;{let e=Ih(e=>Of(e,0,0,0,{r:3.1,h:S,seg:26}));e.rotation.x=Math.PI,e.position.y=S,x.add(e)}x.rotation.order=`YXZ`,i.add(x);let C=Fh(60.2,c+S,-38.6),w=Z.corr,T=[];for(let e of[1,-1]){let t=new Sn;t.position.set(e>0?w.x0+3:w.x1-3,0,w.z1);let n=Ih(t=>{t.add(X.rbox(9.9,29.4,.7,.2,1),{pos:[e*4.95,14.8,0],color:3107654,color2:3899991,rough:.45}),t.add(X.box(9.9,4.5,.82),{pos:[e*4.95,2.5,0],color:0xb9bdc1,rough:.3,metal:1}),t.add(X.box(1.6,5,.86),{pos:[e*8.6,14,0],color:0xc9a14a,rough:.3,metal:1}),t.add(X.torus(2.5,.35,8,24),{pos:[e*4.95,21,0],color:0xc9a14a,rough:.3,metal:1}),t.add(X.cyl(2.4,2.4,.84,24),{pos:[e*4.95,21,0],rot:[Math.PI/2,0,0],color:0xffcf8a,rough:.2,emit:3.2})});t.add(n),i.add(t),T.push({piv:t,s:e})}let E=e=>{for(let t of T)t.piv.rotation.y=-t.s*e},D=(e,t,n,r,i=2.3)=>{for(let o=t;o<=n;o+=i)a.add(e,o,r)},O=(e,t,n,r=6,i=2.5,o=5)=>{for(let s=0;s<o;s++){let c=s/(o-1);a.add(e,t-r/2+r*c,n,.95+i*4*c*(1-c))}},k=e.mouse,A=e.director,ee=t.at(0,{}),te=new Yh(e,{name:`intro`,dur:4.6,bars:!0,skippable:!0,onEnter(e){k.cheeseVisible=!1,b.visible=!0,k.root.visible=!0,e.player.reset(0),k.root.position.copy(v),k.root.rotation.set(0,Math.atan2(y.x-v.x,y.z-v.z),0),k.setState(`reach`,.01),e.groundY=v.y,A.cut(),this.cutB=this.cutC=this.cutD=this.said=this.grab=!1,this.closeup=!0,e.audio?.scene(`intro`)},onUpdate(e,t,n,r){let i=f.pose,a=f.headPos(Fh(0,0,0));if(n<1.55){e.mparams.k=Qu.inOutCubic(J((n-.15)/.75)),n>.98&&!this.grab&&(this.grab=!0,b.visible=!1,k.cheeseVisible=!0,k.setState(`idle`,.18),e.fx.sparkle(y.x,5.2,y.z,8),e.audio?.sfx(`cheese`,3)),this.grab&&(k.override=e=>{e.eye=1.15,e.mouth=.55,e.brow=-.2,e.headY=0,e.lean=0,e.headP=.12,e.chX=0,e.chY=.1,e.chZ=.3,e.chRx=.15,e.chRy=.7,e.chRz=0,e.hL=1,e.hR=1,e.gLx=.17,e.gLy=-.05,e.gLz=-.02,e.gRx=-.12,e.gRy=-.06,e.gRz=.12,e.wristL=.3,e.wristR=.3,e.gripL=.5,e.gripR=.5});let t=Qu.outQuad(n/1.55);A.free(-98.75-.2*t,5.75,-64.35+.25*t,-100.45,5.5,-62.7,30-3*t)}else if(n<2.75){this.cutB||(this.cutB=!0,A.cut(),e.audio?.sfx(`sting`));let t=J((n-1.55)/.3);A.free(-101.2,5.4,-61.6,a.x+.5,a.y-1.2,a.z,Y(54,44,Qu.outCubic(t))),e.focusAt(a.x,a.y,a.z),n>1.95&&!this.said&&(this.said=!0,e.ui.bubble(`UN TOPO!!!`,.5,.2,{life:.72,size:1.15,kind:`shout big`}),A.shake(.6),e.audio?.voice(`cook`,`UN TOPO!!!`,1.4))}else if(n<3.45){this.cutC||(this.cutC=!0,A.cut(),k.override=null,k.setState(`freeze`,.01),k.root.rotation.y=Math.atan2(a.x-v.x,a.z-v.z)+.25,e.audio?.sfx(`squeak`));let t=(n-2.75)/.7;A.free(-102.6+.2*t,5.95,-60.35,v.x,5.72,v.z,24-2*t)}else{this.cutD||(this.cutD=!0,this.closeup=!1,A.cut(),k.setState(`air`,.08),e.audio?.sfx(`jump`));let t=J((n-3.45)/.62),r=t;k.root.position.set(Y(v.x,ee.x,r),Y(v.y,0,t*t)+Math.sin(t*Math.PI)*1.4,Y(v.z,ee.z,r)),k.root.rotation.y=Y(k.root.rotation.y,ee.heading,.2),e.mparams.u=t,e.mparams.vy=1-2*t,e.groundY=t>.7?0:v.y,t>=1&&!this.landed&&(this.landed=!0,k.setState(`run`,.06),k.land(1),e.fx.dust(ee.x,0,ee.z,6,3),e.audio?.sfx(`land`,1));let i=Qu.inOutCubic(J((n-3.45)/1.1));if(A.free(Y(-98.5,ee.x-6.2,i),Y(8.6,2.9,i)+Math.sin(i*Math.PI)*1.2,Y(-68.5,ee.z,i),Y(v.x,ee.x+6,i),Y(5,2.2,i),Y(v.z,ee.z,i),Y(34,40,i)),t>=1){let e=(n-3.45-.62)*o*0;k.root.position.x=ee.x+e}}Um.stand(i,n);let s=Ju((n-1.3)/.35);i.headP=.75*s,i.bend=.3*s,i.eye=1+.45*s,i.brow=-.7*s,i.mouth=n>1.9?1.1:.2*s,i.aLp=Y(i.aLp,1.4,s),i.aRp=Y(i.aRp,1.4,s),i.aLt=1.05*s,i.aRt=-1.05*s,i.aLa=.1,i.aRa=.1,i.aLe=Y(i.aLe,1.85,s),i.aRe=Y(i.aRe,1.85,s),i.headR=n>1.9?Math.sin(n*40)*.05:0,i.y=n>1.9?Math.abs(Math.sin(n*14))*.6:0,f.apply()},onExit(e){this.landed=!1,k.override=null,k.cheeseVisible=!0,b.visible=!1,A.blend(.45),e.audio?.scene(`chase`)}});s.push(te);let j=t.plats[3].s0,ne=t.length,M=j+29,N=j+43,re=j+57,ie=j+71,P=j+86,ae=new Jh(e,{name:`table`,path:t,speed:o,camKeys:[{s:0,dist:6,height:2.7,ahead:6,lookY:2.2},{s:t.lockFrom,dist:6.6,height:3.4,ahead:6,lookY:2.4},{s:j-4,dist:7.6,height:4.4,ahead:6,lookY:2.6,fovH:42},{s:j+8,dist:6.3,height:3.1,ahead:7,lookY:1.8},{s:P,dist:6.2,height:3,ahead:7,lookY:2.2},{s:ne,dist:6.4,height:2.7,ahead:7,lookY:3.6,fovH:44}],onEnter(e){F.on=!1,de(-9),l.script=null,l.ik=null,l.mode=`rage`,k.cheeseVisible=!0,b.visible=!1,h.script=null,g.script=null}});{let n=new tf,r=t.at(N,{});If(n,r.x,r.y,r.z,{len:7.2,ry:r.heading+.08}),ae.hazards.push(new ph(e,{sHit:N,kind:`low`,h:.85,mesh:n.mesh(Hd)}))}{let n=new tf,r=t.at(ie,{});n.push([r.x,r.y,r.z],[0,r.heading,0]),n.add(X.cyl(.14,.14,9.6,8),{pos:[0,4.4,0],rot:[0,0,Math.PI/2],color:2829102,rough:.5,metal:.8});for(let e of[-4.6,4.6])n.add(X.cyl(.2,.2,4.4,8),{pos:[e,2.2,0],color:2829102,rough:.5,metal:.8}),n.add(X.cyl(.7,.8,.25,12),{pos:[e,.12,0],color:2829102,rough:.5,metal:.8});for(let e=0;e<8;e++){let t=-3.5+e*1,r=2.3+e%3*.3;if(n.add(X.cyl(.03,.03,.5,4),{pos:[t,4.15,0],color:0xd9cdb5,rough:.8}),e%3==1)for(let e=0;e<4;e++)df(n,t+(e%2?.15:-.15),3.3-e*.55,e%2?.12:-.12,.9);else n.add(X.capsule(.42,r-.84,10,5),{pos:[t,3.9-r/2,0],color:e%2?9185826:8004381,rough:.5,paint:(e,t,n,r,i,a,o)=>{Math.sin(t*15+e*9)*Math.sin(n*13+t*4)>.5&&o.setRGB(.82,.68,.62)}})}n.pop(),ae.hazards.push(new ph(e,{sHit:ie,kind:`high`,mesh:n.mesh(Hd)}))}for(let[t,n]of[[M,1],[re,1],[P,2]]){let r=new fh(e,{sHit:t,count:n,source:()=>l.source()});n===2&&(r.type=`knife2`),ae.hazards.push(r),l.knives.push(r)}ae.events.push({s:j+2,fn:e=>{let t=l.headPos(Fh(0,0,0));e.say(`TOPO!!!`,t.x-6,t.y+2,t.z,{life:1.4,size:1.1,kind:`shout big`}),e.audio?.voice(`chef`,`TOPO!!!`,1.3),A.shake(.25)}}),ae.events.push({s:j+3,fn:(e,t)=>e.setCheckpoint(t,j+3)}),ae.events.push({s:re+6,fn:(e,t)=>e.setCheckpoint(t,re+6)}),D(ae,6,15,0),D(ae,18,24,1),D(ae,27,t.lockFrom-1,-1),D(ae,j+6,j+20,0),O(ae,N,0,6.5,2.4),D(ae,N+5,re-7,-1),D(ae,re+5,ie-4,1),D(ae,ie-1.5,ie+2.5,0,2),D(ae,ie+6,P-6,0),s.push(ae);let F={on:!1,tb:-9},oe=Fh(Z.chef.x-3.2,28.5,Z.tableZ),se=Fh(t.at(ne,{}).x+3.6,c,Z.tableZ),I=Fh(se.x+2.6,c,Z.A.z1-.2),ce=n.at(0,{}),le=Fh(ce.x+4.5,0,ce.z-3.2),ue=Fh(0,0,0);function de(e){let t=0;if(e<-1)ue.copy(C),t=Math.PI,x.rotation.set(t,0,0),x.position.copy(ue).setY(c+S);else{if(e<-.3){let n=Qu.inOutCubic((e+1)/.7);ue.lerpVectors(C,oe,n),t=Math.PI*(1-n)}else if(e<.06)ue.copy(oe),ue.y+=1.2*Qu.outCubic((e+.3)/.36),t=0;else if(e<.32){let n=Qu.inCubic((e-.06)/.26);ue.lerpVectors(Fh(oe.x,oe.y+1.2,oe.z),se,n),t=0}else ue.copy(se),t=0;x.position.copy(ue),x.rotation.set(t,0,0)}}function fe(e,t){let n=Ju((t+1)/.6),r=t>.06?Qu.inCubic(J((t-.06)/.26)):0;(t-.32)/.2,e.bend=.2*(1-n)+.5*r+.05,e.lean=-.12*n*(1-r)+.3*r,e.y-=2.6*r,e.twist=.15*n*(1-r),e.brow=1,e.mouth=t>.32?.9:.5+.3*Math.sin(t*30),e.eye=1.15,e.headP=.1+.15*r,e.aRp=.9,e.aRe=1.2,e.aRa=.3}let pe=new Yh(e,{name:`bowl`,dur:3.25,bars:!0,onEnter(e){F.on=!0,e.player.reset(0),this.f={},this.clang=this.said1=this.said2=this.cutB=this.cutC=this.landed=this.off=!1,k.setState(`run`,.05),A.blend(.28),l.mode=`bowl`,e.audio?.duck(.6)},onUpdate(e,n,r,i){F.tb=r;let a=k.root.position,o=t.at(ne,this.f);if(r<.32){let t=Qu.outQuad(r/.32);a.set(Y(o.x,se.x,t),c,Z.tableZ),k.root.rotation.y=o.heading,e.groundY=c,r>.12&&k.setState(`freeze`,.08),e.mparams.runRate=20*(1-t)}else if(r<1.05)this.clang||(this.clang=!0,A.shake(.7),e.fx.ring(se.x,c,se.z,8),e.fx.dust(se.x,c,se.z,10,6),e.fx.chunks(se.x,c+1,se.z,14,[.25,.6,.15],8,.4),e.fx.chunks(se.x,c+1,se.z,6,[.8,.1,.05],8,.4),e.audio?.sfx(`clang`,1.2),navigator.vibrate?.(40),k.setState(`run`,.05)),a.copy(se),e.mparams.runRate=0,r>.5&&!this.said1&&(this.said1=!0,l.headPos(Fh(0,0,0)),e.ui.bubble(`PRESO!`,.62,.2,{life:.5,size:1.05}),e.audio?.voice(`chef`,`PRESO! HA HA!`,1.1));else if(r<2.2){let t=J((r-1.18)/.95),n=Qu.inQuad(t),i=.55*Ju((r-1.05)/.12),o=Math.sin(t*Math.PI*3)*1.3*(1-t),s=Y(se.x,I.x,n)+o*.6,u=Y(se.z,I.z,n)+o*.25;a.set(s,c,u),e.mparams.runRate=r>1.18?30:0,r>1.18&&(k.root.rotation.y=Math.atan2(I.x-se.x+Math.cos(t*Math.PI*3)*3*(1-t),I.z-se.z)),x.position.set(s,c+i+Math.abs(Math.sin(r*30))*.12,u),x.rotation.set(Math.sin(r*26)*.07,0,Math.cos(r*22)*.07),r>1.18&&Math.random()<.5&&e.fx.dust(s,c,u,1,2,.5),r>1.3&&!this.said2&&(this.said2=!0,l.headPos(Fh(0,0,0)),e.ui.bubble(`EH?!`,.3,.22,{life:.7,size:1.1,kind:``}),e.audio?.voice(`chef`,`EH?!`,1.5),e.audio?.sfx(`scurry`))}else{this.off||(this.off=!0,k.setState(`tumble`,.06),e.audio?.sfx(`fall`));let t=J((r-2.2)/.78);a.set(Y(I.x,ce.x,t),c*(1-t*t)+Math.sin(t*Math.PI)*1.2,Y(I.z,ce.z,t)),k.root.rotation.set(t<1?t*9:0,Y(k.root.rotation.y,ce.heading,.12),0),e.groundY=0;let n=J((r-2.2)/.72);x.position.set(Y(I.x,le.x,n),(c+.5)*(1-n*n)+Math.sin(n*Math.PI)*1.6,Y(I.z,le.z,n)),x.rotation.set(n*7,0,n*3),n>=1&&!this.bowlHit&&(this.bowlHit=!0,F.spin=0,e.audio?.sfx(`clang`,.8),A.shake(.35),e.fx.sparks(le.x,.2,le.z,8)),t>=1&&!this.landed&&(this.landed=!0,k.root.rotation.set(0,ce.heading,0),k.setState(`run`,.08),k.land(1.5),e.fx.dust(ce.x,0,ce.z,8,4),e.fx.ring(ce.x,0,ce.z,3),e.audio?.sfx(`land`,1.4))}if(r<1.1){let t=Qu.outCubic(J(r/.5));A.free(se.x-9.5+1.2*t,14.3-.2*t,Z.tableZ+6.4,se.x+3.2,17.6-.9*t,Z.tableZ-.8,46-2*t),e.focusAt(se.x,14.5,Z.tableZ)}else r<2.25?(this.cutB||(this.cutB=!0,A.cut()),A.free(I.x+2.2,13.75,I.z+3.6,a.x,c+1.3,a.z,40)):(this.cutC||(this.cutC=!0,A.cut()),A.free(ce.x-5.5,1,ce.z+4.5,a.x,Math.max(1.2,a.y*.75),a.z,48))},onExit(e){this.bowlHit=!1,F.on=!1,F.rest=!0,l.mode=`rage`,l.script=null,l.ik=null,A.blend(.6)}});s.push(pe);let L=n.nearest(-58,Z.aisleP),me=n.length-1.5,he=L+16,ge=L+30,R=L+49,_e=L+71,z=L+94,ve=new Jh(e,{name:`floor`,path:n,speed:o,s1:me,camKeys:[{s:0,dist:6.2,height:2.5,ahead:6,lookY:2.6},{s:86,dist:6.2,height:2.5,ahead:6,lookY:2.6},{s:L-30,dist:7,height:3.6,ahead:5,lookY:1.9},{s:L+6,dist:6.4,height:2.8,ahead:6,lookY:2.9,side:.9,yaw:.12},{s:z-12,dist:6.4,height:2.8,ahead:6,lookY:2.9,side:.9,yaw:.12},{s:z+6,dist:6.3,height:2.9,ahead:6,lookY:2.2},{s:me,dist:6.6,height:2.6,ahead:7,lookY:4.2,fovH:44}],onEnter(e){h.mode=`idle`,g.mode=`idle`,h.pan.visible=!1,g.pan.visible=!1,this.arg=0,E(0)}}),ye=[new yh(e,{sHit:30,variant:`A`}),new yh(e,{sHit:53,variant:`truck`,vCart:11}),new yh(e,{sHit:76,variant:`low`,vCart:12,stopAt:42})];ye[2].onCrash=e=>{A.shake(.7),e.audio?.sfx(`crash`),e.ui.toast(`CRASH!`,``)},ve.hazards.push(...ye),ve.hazards.push(new bh(e,{sHit:he,item:`tomato`,aim:`random`})),ve.hazards.push(new bh(e,{sHit:ge,item:`onion`,aim:`player`,lockAt:1})),ve.hazards.push(new xh(e,{sHit:R})),ve.hazards.push(new bh(e,{sHit:_e,item:`crate`,aim:`player`,lockAt:1.05,fallT:.7,tele:.9}));let be=new Sh(e,{sHit:z});ve.hazards.push(be),ve.events.push({s:L-8,fn:(e,t)=>e.setCheckpoint(t,L-8)}),ve.events.push({s:_e+7,fn:(e,t)=>e.setCheckpoint(t,_e+7)}),ve.events.push({s:8,fn:e=>{let t=p.h.headPos(Fh(0,0,0));e.say(`ATTENZIONE!`,t.x,t.y+3,t.z,{life:1.2,size:.8}),e.audio?.voice(`waiter`,`ATTENZIONE!`)}}),ve.events.push({s:me-32,fn:e=>{e.say(`È COLPA TUA!`,Z.corrX-5,20,40,{life:1.1,size:.8}),e.audio?.voice(`handA`,`E COLPA TUA!`)}}),ve.events.push({s:me-15,fn:e=>{e.say(`NO! TUA!`,Z.corrX-9,17,44,{life:.9,size:.75}),e.audio?.voice(`handB`,`NO! TUA!`,1.2)}}),D(ve,6,21,0),D(ve,39,45,1),D(ve,62,68,-1),D(ve,88,102,0);for(let e=L-40;e<L-2;e+=2.4)a.add(ve,e,0);D(ve,he+5,ge-6,0),O(ve,R,0,6.5,2.5),D(ve,R+6,_e-9,1),D(ve,_e+8,z-9,0),D(ve,z+8,me-14,0),a.add(ve,L-22,0,1.4,!0),s.push(ve);let xe=r.at(4,{}),Se={ax:59,az:50.5,bx:51.4,bz:50.5},Ce={calm:0};function B(e,t){Ce.calm=t}let we=(e,t)=>{let n=Ce.calm,r=1-n;e.bend=.12,e.lean=.1,e.y=-.5,e.lLp=.35,e.lLk=.5,e.lRp=-.3,e.lRk=.1,e.aLp=2.35+.12*Math.sin(t*13)*r,e.aLt=.35,e.aLa=.25,e.aLe=.75+.2*Math.sin(t*13+1)*r,e.gripL=1,e.aRp=1.4,e.aRe=.4,e.aRa=.05,e.gripR=1,e.brow=1,e.mouth=r*(.6+.4*Math.sin(t*17)),e.eye=1.1,e.headP=.08,n>0&&(Eh(h.h,k.root.position,n),e.brow=Y(1,-.2,n),e.eye=1+.25*n)},Te=e=>{e.reach(-1,Fh(Se.bx+2.2,19.4,Se.bz-.4),Fh(Se.ax-2,12,Se.az-9))},Ee=(e,t)=>{let n=Ce.calm,r=1-n,i=Math.sin(t*21)*.02*r;e.lean=-.1,e.bend=-.06,e.y=.35,e.tilt=i,e.lLa=-.35,e.lRa=-.35,e.aRp=1.4,e.aRt=-1.05,e.aRa=.1,e.aRe=1.9,e.aLp=1,e.aLe=1.2,e.aLa=.1,e.gripL=.8,e.brow=-.8,e.eye=1.35,e.mouth=r*(.35+.4*Math.abs(Math.sin(t*11))),e.headP=-.18,e.headR=.1*r,n>0&&(Eh(g.h,k.root.position,n),e.brow=-.3)},De=e=>{e.reach(1,Fh(Se.bx+3.3,18,Se.bz-1),Fh(Se.bx+1.5,11,Se.bz-8))},Oe=()=>{h.h.root.position.set(Se.ax,0,Se.az),h.h.root.rotation.y=-Math.PI/2,g.h.root.position.set(Se.bx,0,Se.bz),g.h.root.rotation.y=Math.PI/2,h.mode=`idle`,g.mode=`idle`,h.pan.visible=!1,g.pan.visible=!1,_.visible=!0,h.h.ikOff(1),h.h.ikOff(-1),g.h.ikOff(1),g.h.ikOff(-1),h.script=we,g.script=Ee,h.post=Te,g.post=De},V=new Yh(e,{name:`silence`,dur:2.35,bars:!0,onEnter(e){this.f0=n.at(me,{}),e.player.reset(0),k.setState(`slide`,.08),this.cut1=this.cut2=this.cut3=this.go=!1,Oe(),A.blend(.3),e.audio?.scene(`silence`),e.audio?.sfx(`skid`)},onUpdate(e,t,n,i){let a=k.root.position,o=this.f0;if(n<.5){let t=Qu.outCubic(n/.5);a.set(Y(o.x,xe.x,t),0,Y(o.z,xe.z,t)),k.root.rotation.y=xe.heading,e.mparams.u=.3,Math.random()<.6&&e.fx.dust(a.x,0,a.z+.5,1,2.5,.6),n>.38&&k.setState(`freeze`,.1),B(n,0),A.free(64.6,1.8,35.4,56,11,Se.az,50),e.focusAt(54.4,14,Se.az)}else if(n<1.25){this.cut1||(this.cut1=!0,A.cut()),B(n,Ju((n-.55)/.35)),e.focusAt(54.4,20,Se.az);let t=(n-.5)/.75;A.free(54.3,Y(9,12.5,t),Y(26.4,30.5,t),54.4,Y(13.5,16.5,t),Se.az,44-3*t)}else if(n<1.75){this.cut2||(this.cut2=!0,A.cut(),k.root.rotation.y=Math.atan2(Se.ax-xe.x,Se.az-xe.z),e.audio?.sfx(`gulp`)),B(n,1);let t=(n-1.25)/.5;A.free(xe.x-3.1+.2*t,1.5,xe.z+3.6,xe.x,1.25,xe.z,22-t)}else{this.cut3||(this.cut3=!0,A.cut(),_.visible=!1,h.script=null,g.script=null,h.post=null,g.post=null,h.h.ikOff(1),h.h.ikOff(-1),g.h.ikOff(1),g.h.ikOff(-1),h.startChase(r,10,6.8),g.startChase(r,10.5,10.4),e.ui.bubble(`PRENDILO!!!`,.5,.2,{life:.9,size:1.05,kind:`shout big`}),e.audio?.voice(`handA`,`PRENDILO!!!`,1.3),e.audio?.scene(`chase2`),A.shake(.4),k.setState(`run`,.08));let t=J((n-1.75)/.6);k.root.rotation.y=Y(k.root.rotation.y,xe.heading,.3),e.mparams.runRate=26,A.free(63.2,2+.4*t,61,59.5,7.5,46,52)}},onExit(e){A.blend(.35)}});s.push(V);let ke=[22,39,55,70],Ae=new Jh(e,{name:`corridor`,path:r,speed:o,s0:4,s1:87,camKeys:[{s:0,dist:7.4,height:2.2,ahead:5,lookY:6.4,yaw:Math.PI,fovH:58,follow:.5,vmax:88},{s:87,dist:7.4,height:2.2,ahead:5,lookY:6.4,yaw:Math.PI,fovH:58,follow:.5,vmax:88}],onEnter(e){E(0),_.visible=!1,h.script=null,g.script=null,h.post=null,g.post=null,h.mode!==`chase`&&(h.startChase(r,this.s-2,4.5),g.startChase(r,this.s-2.5,-4.5)),h.side=-1,g.side=1,h.swing=null,g.swing=null,k.override=e=>{e.eye=1.4,e.brow=-.5,e.mouth=.75,e.lookY=.35,e.headP-=.12}}});Ae.hazards.push(new Ch(e,{sHit:ke[0],who:h}),new Ch(e,{sHit:ke[1],who:g}),new Ch(e,{sHit:ke[2],who:h,lockAt:.52,tele:.52}));{let t=new Ch(e,{sHit:ke[3],who:h,lockAt:.55,tele:.55}),n=new Ch(e,{sHit:ke[3],who:g,lockAt:.55,tele:.55,type:`pan2`});n.pickLanes=(e,t)=>[e===0?t()<.5?-1:1:-e],t.pickLanes=e=>[e],Ae.hazards.push(t,n)}Ae.events.push({s:ke[1]+6,fn:(e,t)=>e.setCheckpoint(t,ke[1]+6)}),D(Ae,8,ke[0]-6,0),D(Ae,ke[0]+6,ke[1]-6,1),D(Ae,ke[1]+6,ke[2]-6,-1),D(Ae,ke[2]+6,ke[3]-6,0),D(Ae,ke[3]+6,85,0),s.push(Ae);let je=new Yh(e,{name:`doors`,dur:1,bars:!0,dof:.6,onEnter(e){this.f0=r.at(87,{}),k.override=null,k.setState(`hero`,.08),e.player.reset(0),A.cut(),this.bam=!1,e.audio?.sfx(`jump`),e.audio?.scene(`finale`)},onUpdate(e,t,n,r){let i=this.f0,a=k.root.position;e.slowTarget=n<.22?1:.2;let o=J(+n),s=Y(i.z,w.z1+6.5,o);a.set(i.x,2.6*Math.sin(o*Math.PI*.85)+.3,s),k.root.rotation.set(0,i.heading,0),e.groundY=0;let c=J((s-(w.z1-6))/4);E(Qu.outBack(c)*1.5),c>0&&!this.bam&&(this.bam=!0,A.shake(.6),e.flash=.9,e.audio?.sfx(`doors`),e.fx.dust(i.x,0,w.z1,12,8,1.2));for(let e of[h,g]){e.script=(e,t)=>{e.bend=1.15,e.lean=.55,e.y=-4.2,e.aLp=2.9,e.aRp=2.9,e.aLe=.1,e.aRe=.1,e.lLp=-.7,e.lRp=-.9,e.lLk=.5,e.lRk=.7,e.mouth=1.1,e.brow=1,e.eye=1.3,e.headP=-.7},e.h.ikOff(1),e.h.ikOff(-1);let t=e.h.root;t.position.z=Math.min(t.position.z+11*r,w.z1-10),e.pan.position.y+=7*r,e.pan.position.z+=9*r,e.pan.rotation.x+=10*r}A.free(i.x+2.2-+o,1.2+.4*o,w.z1+14-2.5*o,i.x-.3,4.2,w.z1-3,46-3*o)},onExit(e){e.slowTarget=.2}});s.push(je);let H=Nh(e,{clips:s,P3:r,END3:87,V:Fh,chasers:[h,g],doorsCine:je})||{};return{clips:s,firstRun:1,titleShot:(e,t)=>{let n=t*.25;A.free(-103.5+Math.sin(n)*.25,6.15+Math.sin(t*.4)*.06,-58.2,-100.2,6.05,-62,22),k.root.position.copy(v),k.root.rotation.y=-.5,k.setState(`idle`),k.cheeseVisible=!1,b.visible=!0,e.groundY=v.y,e.focusPoint?.set(v.x,v.y+1.3,v.z)},update:(e,t)=>{let r=e.clip,i=e.state===`play`;if(r===ae&&i&&(F.tb=(ae.s-ne)/o,F.on=F.tb>-1.2),F.on&&(r===ae||r===pe)){let t=F.tb;(r===ae||t<.32)&&de(t),t>-1&&!F.salad&&r===ae&&(F.salad=!0),l.script=e=>{Eh(l.h,k.root.position,.45),fe(e,t)},l.ik=t<.55?Fh(x.position.x+1.6,x.position.y+(t<-.3?-1.25*(1-Ju((t+1)/.7)):S*.55),x.position.z+1.2):null,t>-.75&&t<-.4&&Math.random()<.6&&i&&e.fx.chunks(x.position.x,x.position.y,x.position.z,2,Math.random()<.7?[.25,.6,.15]:[.8,.1,.05],3,.38)}else r!==pe&&l.script&&(l.script=null,l.ik=null);if(r!==ae&&(F.salad=!1),F.spin!==void 0&&F.spin<3){F.spin+=t;let e=Math.exp(-F.spin*1.6);x.position.set(le.x,.1+.9*e*Math.abs(Math.sin(F.spin*9)),le.z),x.rotation.set(Math.PI+.5*e*Math.sin(F.spin*14),F.spin*3,.5*e*Math.cos(F.spin*14))}l.update(t,o,r===ae?ae.s:-999);for(let e of u)e.update(t);if(p.update(t),r===ve){let r=(z-ve.s)/o,i=ve.s>z-45&&ve.s<z+30;if(i&&!m.placed){let e=n.at(z-1.5,{});m.place(e.x+e.rx*be.side*8.6,e.z+e.rz*be.side*8.6,e.heading-be.side*Math.PI/2),m.placed=!0}i||(m.placed=!1),m.update(t,r,i),ve.s>me-60&&(h.mode===`idle`&&h.script||Oe(),B(e.playTime,0))}else m.h.root.visible=!1;let a=r===Ae?Ae.s:r===je?89:4;h.update(t,a),g.update(t,a),f.root.visible=k.root.position.x<-60,d.update?.(t,e),H.update?.(e,t)},hazards:s.flatMap(e=>e.hazards||[]),routes:{P1:t,P2:n,P3:r,...H.routes||{}},reroll(e){for(let t of s)for(let n of t.hazards||[])n.failCount=0,n.roll(e.rng);F.spin=void 0,F.rest=!1},failAnim(e,t){let n=t===`flat`;k.override=null,k.setState(n?`idle`:`dazed`,.05),k.squashExtra=n?.1:1,t===`splat`&&e.fx.chunks(k.root.position.x,1,k.root.position.z,12,[.75,.06,.03],6,.4)},failUpdate(e,t,n){t===`flat`&&(k.squashExtra=n<.7?.1:Y(.1,1.15,Qu.outElastic(J((n-.7)/.5))))},failReset(e){k.root.rotation.set(0,k.root.rotation.y,0)},resultsShot(e,t){}}}var Rh=new qt,zh=new Ti,Bh=new _r,Vh=new qt,Hh=new Ct,Uh=new G,Wh=new G,Gh=new rn,Kh=class{constructor(e,t,n=320){let r=t.cheeseGeo.clone();r.scale(.55,.55,.55),r.translate(0,-.11,0);let i=r.attributes.aPbr.array;for(let e=2;e<i.length;e+=3)i[e]=.5;this.mesh=new xi(r,ap({}),n),this.mesh.count=0,this.mesh.frustumCulled=!1,this.mesh.castShadow=!1,e.add(this.mesh),this.items=[],this.fx=t,this.time=0,this.max=n}add(e,t,n,r=.95,i=!1){if(this.items.length>=this.max)return;let a=e.path.at(t,{});this.items.push({clip:e,s:t,lane:n,y:a.y+r,x:a.x+a.rx*n*Z.lane,z:a.z+a.rz*n*Z.lane,big:i,taken:!1,seed:this.items.length*.7,pop:0})}get total(){return this.items.reduce((e,t)=>e+(t.big?5:1),0)}restore(e,t){for(let n of this.items)n.clip===e&&n.s>=t&&(n.taken=!1)}restoreAll(){for(let e of this.items)e.taken=!1}collect(e,t,n,r){let i=0;for(let a of this.items){if(a.taken||a.clip!==e)continue;let o=a.s-t;if(o>1.1||o<-1.1||Math.abs(a.lane*Z.lane-n)>1.15)continue;let s=e.frame.y;Math.abs(a.y-(s+r+.9))>1.7||(a.taken=!0,a.pop=1,i+=a.big?5:1,this.fx.sparkle(a.x,a.y,a.z,a.big?14:6))}return i}update(e,t,n,r){this.time+=e;let i=this.time,a=0;for(let e=0;e<this.items.length;e++){let o=this.items[e];if(o.taken||(o.x-t.x)**2+(o.z-t.z)**2>4900)continue;let s=n===o.clip?Math.max(0,Math.min(1,(o.s-r+3.2)/1.6)):1;if(s<=0)continue;let c=(o.big?1.9:1)*(1+.08*Math.sin(i*6+o.seed))*s;Gh.set(.25,i*2.6+o.seed,.12),Hh.setFromEuler(Gh),Uh.set(o.x,o.y+Math.sin(i*3.2+o.seed)*.14,o.z),Wh.setScalar(c),Vh.compose(Uh,Hh,Wh),this.mesh.setMatrixAt(a++,Vh)}this.mesh.count=a,this.mesh.instanceMatrix.needsUpdate=!0}},qh=(e,t,n)=>{let r=e[0],i=e[e.length-1];if(t<=r.s)i=r;else if(t>=i.s)r=i;else for(let n=0;n<e.length-1;n++)if(t>=e[n].s&&t<=e[n+1].s){r=e[n],i=e[n+1];break}let a=r===i?0:Ju((t-r.s)/(i.s-r.s));for(let e in th){let t=r[e]??th[e];n[e]=t+((i[e]??th[e])-t)*a}return n},Jh=class{constructor(e,t){Object.assign(this,{type:`run`,speed:13.5,s0:0,hazards:[],events:[],camKeys:[{s:0}],checkpoints:[],name:`run`},t),this.game=e,this.s1=t.s1??this.path.length,this.frame={},this.cam={},this.s=this.s0,this.ei=0,this.checkpoints=[{s:this.s0},...this.checkpoints].sort((e,t)=>e.s-t.s),this.events.sort((e,t)=>e.s-t.s)}enter(e){let t=this.game;for(this.s=e??this.s0,this.ei=0;this.ei<this.events.length&&this.events[this.ei].s<this.s-.01;)this.ei++;for(let e of this.hazards)e.reset(this.s,t);t.player.reset(0),t.mouse.setState(`run`,.08),t.mouse.override=null,this.onEnter?.(t,this),this.path.at(this.s,this.frame),t.placeMouse(this.frame),t.ui.showHud(!0),t.ui.letterbox(!1)}checkpointBefore(e){let t=this.checkpoints[0];for(let n of this.checkpoints)n.s<=e+.01&&(t=n);return t}update(e,t){let n=this.game,r=n.player,i=this.path;this.s+=this.speed*e;let a=i.lockFrom!==void 0&&this.s>i.lockFrom&&this.s<i.lockTo;a&&!r.locked?(r.lane!==0&&(r.lane=0,r.fromX=r.x,r.laneT=0),r.locked=!0):!a&&r.locked&&(r.locked=!1),r.update(e);let o=i.at(this.s,this.frame);n.placeMouse(o);let s=i.yFn?.air?i.yFn.air(this.s):null,c=n.mouse;for(s?(c.setState(`air`,.07),n.mparams.u=s.u,n.mparams.vy=s.vy,this.wasHop=!0):(this.wasHop&&(this.wasHop=!1,c.land(.8),n.fx.dust(c.root.position.x,o.y,c.root.position.z,4,2.5),n.audio?.sfx(`land`,.6)),r.air?(c.setState(`air`,.06),n.mparams.u=r.jumpU,n.mparams.vy=r.vyN):r.sliding?(c.setState(`slide`,.05),n.mparams.u=r.slideU):c.setState(`run`,.09)),n.mparams.lateral=-r.vx,n.mparams.runRate=26;this.ei<this.events.length&&this.events[this.ei].s<=this.s;)this.events[this.ei++].fn(n,this);let l=1,u=null,d=this._blocked||(this._blocked=new Set);d.clear();for(let t of this.hazards){let r=t.update(this.s,e,n,this);if(n.state!==`play`)return;if(r){if(r.blocked)for(let e of r.blocked)d.add(e);r.danger&&(u=r.need,r.slow<l&&(l=r.slow))}}let f=null;if(u===`up`||u===`down`?f=[u]:u===`lane`&&(f=[],r.lane>-1&&!d.has(r.lane-1)&&f.push(`left`),r.lane<1&&!d.has(r.lane+1)&&f.push(`right`),f.length||f.push(r.lane<=0?`right`:`left`)),this.lastHint=f,n.slowTarget=l,f&&l<1){let e=n.director.right.x*o.rx+n.director.right.z*o.rz<0;n.ui.showHint(e?f.map(e=>e===`left`?`right`:e===`right`?`left`:e).reverse():f)}else n.ui.hideHint();let p=n.pickups.collect(this,this.s,r.x,r.y);p&&n.addCheese(p),qh(this.camKeys,this.s,this.cam),this.onCam?.(n,this,this.cam),n.director.rig(o,r.x,r.y,this.cam,e),this.onUpdate?.(n,this,e),this.s>=this.s1&&n.state===`play`&&n.nextClip()}},Yh=class{constructor(e,t){Object.assign(this,{type:`cine`,dur:1,name:`cine`,skippable:!1},t),this.game=e,this.t=0}enter(){this.t=0;let e=this.game;e.ui.hideHint(),e.slowTarget=1,e.ui.showHud(!this.bars),e.ui.letterbox(!!this.bars),this.onEnter?.(e,this)}update(e,t){this.t+=e;let n=this.game;this.onUpdate?.(n,this,this.t,e),this.t>=this.dur&&n.state===`play`&&(this.onExit?.(n,this),n.nextClip())}},Xh=class{constructor(e){this.app=e,this.scene=e.scene,this.ui=e.uiLayer,this.audio=e.audio||null,this.fx=new ih(e.particles),this.people=[],this.cast=Gm(e.models,this.people);let t=e.quality.tier;this.lodDist=t===`high`?44:t===`med`?34:24,this.shadowDist=t===`low`?30:42,this.director=new nh(e),this.mouse=new xp(e.models,{tier:e.quality.tier}),this.mouse.addTo(this.scene),this.player=new Qm,this.mparams={u:0,vy:0,lateral:0,runRate:20.5},this.rng=$u(Math.random()*1e9|0),this.fx.cheeseGeo=this.mouse.cheeseGeo,this.pickups=new Kh(this.scene,this.fx),this.state=`boot`,this.timeScale=1,this.slowTarget=1,this.hitstop=0,this.cheese=0,this.fails=0,this.playTime=0,this.cheeseAtCp=0,this.flash=0,this.blob=new Yr(new no(1,1),new Lr({map:bd(0,1.5),color:0,transparent:!0,opacity:.5,depthWrite:!1,toneMapped:!1})),this.blob.rotation.x=-Math.PI/2,this.blob.renderOrder=2,this.scene.add(this.blob),this.groundY=0,this.markers=new uh(this.scene),this.seen={},this.focusPoint=new G,this.focusSet=!1,this.dofRange=9;let n=Lh(this);this.clips=n.clips,this.level=n,this.ci=0,this.clip=null,this.cp={ci:n.firstRun,s:null};let r=this.player,i=this.mouse;r.on((e,t)=>{let n=i.root.position,r=this.groundY;if(e===`jump`)this.fx.dust(n.x,r,n.z,4,2.2),this.audio?.sfx(`jump`);else if(e===`land`)i.land(t),this.fx.dust(n.x,r,n.z,5,3),this.fx.ring(n.x,r,n.z,2.2),this.audio?.sfx(`land`,t);else if(e===`lane`){this.audio?.sfx(`swish`);let e=this.clip.frame;this.fx.dust(n.x-e.rx*t*.4,r,n.z-e.rz*t*.4,2,2,.5)}else e===`bump`?(i.bump(1),this.audio?.sfx(`bump`)):e===`slide`?(this.audio?.sfx(`slide`),this.fx.dust(n.x,r,n.z,4,3)):e===`dive`&&this.audio?.sfx(`swish`)}),e.input.on(e=>this.onInput(e)),document.addEventListener(`visibilitychange`,()=>{this.hidden=document.hidden,this.audio?.setPaused(document.hidden)})}showTitle(){this.state=`title`,this.ui.showTitle(!0),this.ui.showHud(!1),this.ui.letterbox(!1),this.level.titleShot(this,0),this.director.cut(),this.mouse.root.visible=this.level.titleMouse?.(this)??!0}startRun(e=!1){this.cheese=0,this.fails=0,this.playTime=0,this.cheeseAtCp=0,this.ui.setCheese(0,!1),this.rng=$u(Math.random()*1e9|0),this.seen={},this.pickups.restoreAll(),this.level.reroll?.(this),this.ui.showTitle(!1),this.ui.hideResults(),this.ui.clearBubbles(),this.app.gfx.iris.r=9,this.slowTarget=1,this.timeScale=1,this.rewound=!1,this.state=`play`,this.ci=e?this.level.firstRun:0,this.cp={ci:this.level.firstRun,s:null},this.clip=this.clips[this.ci],this.clip.enter(),this.director.cut(),this.audio?.startMusic()}nextClip(){this.ci++,this.ci>=this.clips.length?this.finish():(this.clip=this.clips[this.ci],this.clip.enter(),this.clip.type===`run`&&(this.cp={ci:this.ci,s:this.clip.s0},this.cheeseAtCp=this.cheese))}finish(){this.state=`results`;let e=this.pickups.total,t=this.cheese/Math.max(1,e),n=1+ +(this.fails<=2)+ +(this.fails===0&&t>.6);this.ui.showHud(!1),this.ui.hideHint(),this.ui.showResults({cheese:this.cheese,total:e,fails:this.fails,time:this.playTime,stars:n},()=>this.startRun(!0)),this.audio?.sfx(`win`)}addCheese(e){this.cheese+=e,this.ui.setCheese(this.cheese),this.audio?.sfx(`cheese`,this.cheese)}onInput(e){if(this.state===`title`){(e===`tap`||e===`up`)&&(this.audio?.unlock(),this.startRun(!1));return}if(this.state!==`play`)return;if(this.clip.type===`cine`){this.clip.skippable&&e===`tap`&&this.clip.t>.4&&(this.clip.onExit?.(this,this.clip),this.nextClip());return}if(e===`tap`)return;let t=e;if(e===`left`||e===`right`){let n=this.clip.frame;this.director.right.x*n.rx+this.director.right.z*n.rz<0&&(t=e===`left`?`right`:`left`)}this.player.input(t)}placeMouse(e){let t=this.player,n=this.mouse.root;n.position.set(e.x+e.rx*t.x,e.y+t.y,e.z+e.rz*t.x),n.rotation.set(0,e.heading,0),this.groundY=e.y}setCheckpoint(e,t){this.cp={ci:this.clips.indexOf(e),s:t},this.cheeseAtCp=this.cheese}fail(e=`squash`,t={}){if(this.state!==`play`)return;this.state=`fail`,this.failT=0,this.failKind=e,this.failInfo=t,this.fails++,this.slowTarget=1,this.timeScale=1,this.hitstop=.09,this.ui.hideHint(),this.director.shake(.75),this.director.punch(5),this.flash=.5;let n=this.mouse.root.position;this.fx.stars(n.x,n.y+1,n.z,10),this.audio?.sfx(`hit`,e),this.audio?.duck(1.2),navigator.vibrate?.(60),this.level.failAnim(this,e,t)}updateFail(e,t){this.failT+=t,this.level.failUpdate?.(this,this.failKind,this.failT,e);let n=this.app.gfx,r=this.mouse.root.position,i=Uh.set(r.x,r.y+.8,r.z).project(this.app.camera);if(this.failT>1.05&&this.failT<1.5)n.iris.x=J(i.x*.5+.5,.1,.9),n.iris.y=J(i.y*.5+.5,.1,.9),n.iris.r=Y(1.4,0,Qu.inCubic((this.failT-1.05)/.4));else if(this.failT>=1.5&&!this.rewound)this.rewound=!0,n.iris.r=0,this.restoreCheckpoint();else if(this.failT>=1.6){let e=(this.failT-1.6)/.35,t=Uh.set(r.x,r.y+.8,r.z).project(this.app.camera);n.iris.x=J(t.x*.5+.5,.1,.9),n.iris.y=J(t.y*.5+.5,.1,.9),n.iris.r=Y(0,1.5,Qu.outCubic(e)),e>=1&&(n.iris.r=9,this.rewound=!1,this.state=`play`)}}restoreCheckpoint(){let e=this.cp;this.cheese=this.cheeseAtCp,this.ui.setCheese(this.cheese,!1),this.ci=e.ci,this.clip=this.clips[this.ci],this.app.particles.clear(),this.ui.clearBubbles(),this.mouse.squashExtra=1,this.mouse.cheeseVisible=!0,this.mouse.root.visible=!0,this.mouse.override=null,this.level.failReset?.(this),this.pickups.restore(this.clip,e.s??this.clip.s0),this.clip.enter(e.s??void 0),this.mouse.resetTail(),this.director.cut(),this.frozen=.001}update(e){if(this.hidden)return;this.timeScale=Xu(this.timeScale,this.slowTarget,this.slowTarget<this.timeScale?16:7,e);let t=this.timeScale;this.hitstop>0&&(this.hitstop-=e,t=.02);let n=e*t,r=this.app.gfx.look,i=J((1-this.timeScale)/.7);r.focus=Xu(r.focus,this.state===`play`?i:0,10,e),r.sat=1.1-.22*r.focus,r.ca=.012*r.focus+this.director.trauma*.02,this.flash=Math.max(0,this.flash-e*3.2),r.flash=this.flash*.6,this.markers.begin(e),this.state===`play`?(this.playTime+=e,this.clip.update(n,e)):this.state===`fail`?this.updateFail(n,e):this.state===`title`?(this.titleT=(this.titleT||0)+e,this.level.titleShot(this,this.titleT)):this.state===`results`&&this.level.resultsShot?.(this,n),this.markers.end(),this.level.update?.(this,n,e),this.mouse.groundY=this.groundY,this.mouse.setDetail(this.state===`play`&&!!this.clip.closeup),this.mouse.update(n,this.mparams);let a=this.mouse.root.position,o=Math.max(0,a.y-this.groundY),s=1.5*(1+o*.12)*!!this.mouse.root.visible;this.blob.position.set(a.x,this.groundY+.035,a.z),this.blob.scale.set(s,s,1),this.blob.material.opacity=.55/(1+o*.35),this.pickups.update(n,a,this.clip,this.clip&&this.clip.type===`run`?this.clip.s:-1e9),this.director.update(n,e);{let t=this.app.camera,n=this.state===`play`&&this.clip.type===`cine`?this.clip.dof??1:this.state===`title`||this.state===`results`?.8:0;r.dof=Xu(r.dof,n,n>r.dof?8:5,e),this.focusSet||this.focusPoint.set(a.x,a.y+1,a.z),this.focusSet=!1;let i=Uh.set(0,0,-1).transformDirection(t.matrixWorld),o=Math.max(.5,(this.focusPoint.x-t.position.x)*i.x+(this.focusPoint.y-t.position.y)*i.y+(this.focusPoint.z-t.position.z)*i.z);r.dofFocus=this.director.cutFrame?o:Xu(r.dofFocus,o,12,e),r.dofRange=Math.max(2.5,o*.9)*(this.dofScale??1)}let c=this.app.camera,l=c.position;Rh.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse),zh.setFromProjectionMatrix(Rh);for(let e of this.people){if(!e.root.visible)continue;let t=e.root.position,n=e.opt.scale,r=Math.hypot(t.x-l.x,t.z-l.z);Bh.center.set(t.x,t.y+14*n,t.z),Bh.radius=19*n,e.skin.visible=zh.intersectsSphere(Bh),e.setLod(r>this.lodDist),e.setShadows(r<this.shadowDist)}return this.ui.update(e),this.audio?.update(e,this.timeScale),this.app.focus.copy(a),n}screen(e,t,n,r={}){return Uh.set(e,t,n).project(this.app.camera),r.x=J(Uh.x*.5+.5,.16,.84),r.y=J(1-(Uh.y*.5+.5),.12,.8),r.behind=Uh.z>1,r}focusAt(e,t,n){this.focusPoint.set(e,t,n),this.focusSet=!0}say(e,t,n,r,i){let a=this.screen(t,n,r);return this.ui.bubble(e,a.x,a.y,i)}},Zh=()=>new Promise(e=>requestAnimationFrame(()=>e())),Qh=new class{constructor(){this.params=new URLSearchParams(location.search),this.canvas=document.getElementById(`gl`),this.ui=document.getElementById(`ui`),this.bootBar=document.getElementById(`bootbar`),this.debug=this.params.has(`shot`)||this.params.has(`debug`)}progress(e){this.bootBar&&(this.bootBar.style.width=Math.round(e*100)+`%`)}async init(){let e=this.params;this.gfx=new Wu(this.canvas),this.quality=new Gu(this.gfx,e.get(`q`)),e.has(`pr`)&&(this.quality.pr=+e.get(`pr`),this.quality.locked=!0),ad(this.gfx.renderer.capabilities.getMaxAnisotropy()),this.quality.resize(),this.progress(.15),await Zh(),this.models=await new Tm().load(new URL(window.__modelsUrl||`models.pack`,document.baseURI).href),this.progress(.25),await Zh();let t=this.scene=new jn;t.background=new K(1839371),t.fog=new An(2824720,.0036),t.environment=Ed(this.gfx.renderer),t.environmentIntensity=1,this.camera=new es(60,1,.4,420),this.progress(.3),await Zh(),this.lights=new jd(t,this.quality.shadowSize),this.quality.onChange=e=>{e===`shadow`&&this.lights.setShadowSize(this.quality.shadowSize)},this.kitchen=$f(),t.add(this.kitchen.root),this.progress(.6),await Zh(),this.particles=new Td(800),this.particles.scale=this.quality.particleScale,t.add(this.particles.mesh),this.ambient=new tp(t,this.kitchen.fx,this.particles,this.lights),this.input=new Ku(document.body),this.uiLayer=new Vp(this.ui),this.audio=new Up,this.focus=new G(0,0,-40),this.progress(.8),await Zh(),e.has(`nogame`)||(this.game=new Xh(this)),this.progress(.95),await Zh(),window.addEventListener(`resize`,()=>this.resize()),window.addEventListener(`orientationchange`,()=>setTimeout(()=>this.resize(),250)),this.resize()}resize(){this.quality.resize();let e=window.innerWidth/window.innerHeight;this.camera.aspect=e,this.camera.updateProjectionMatrix()}setFov(e=40,t=72,n=36){let r=this.camera.aspect,i=2*Math.atan(Math.tan(e*Math.PI/360)/r)*180/Math.PI;i=Math.min(t,Math.max(n,i)),Math.abs(i-this.camera.fov)>.01&&(this.camera.fov=i,this.camera.updateProjectionMatrix())}frame(e){let t=e;this.game&&(t=this.game.update(e)??0),this.studio||this.ambient.update(t,this.camera.position),this.particles.update(t),this.lights.update(this.focus,t),this.camera.updateMatrixWorld(),ip(this.camera,this.lights.dir,this.lights.key.color,this.lights.key.intensity*.45,this.gfx.time),this.gfx.render(this.scene,this.camera,e)}bot(){let e=this.game,t=e.clip;t&&t.type===`run`&&e.state===`play`&&t.lastHint&&t.lastHint.length&&e.player.input(t.lastHint[0])}async start(){await this.init();let e=this.params;if(e.has(`cam`)){let t=e.get(`cam`).split(`,`).map(Number);if(this.camera.position.set(t[0],t[1],t[2]),this.camera.lookAt(t[3],t[4],t[5]),t[6]&&(this.camera.fov=t[6],this.camera.updateProjectionMatrix()),this.focus.set(t[3],0,t[5]),e.has(`focus`)){let t=e.get(`focus`).split(`,`).map(Number);this.focus.set(t[0],t[1],t[2])}}if(document.getElementById(`boot`).style.display=`none`,e.has(`studio`)){this.studio=!0,this.kitchen.root.visible=!1,this.scene.fog=null,this.lights.practicals.length=0;for(let e of this.lights.points)e.intensity=0;for(let e of this.scene.children)e.isInstancedMesh&&e!==this.particles.mesh&&(e.visible=!1);this.scene.background=new K(e.get(`studio`)===`dark`?2499619:7828078);let t=new Yr(new Fi(400,48),new _o({color:e.get(`studio`)===`dark`?2894377:9078144,roughness:.95}));if(t.rotation.x=-Math.PI/2,t.receiveShadow=!0,this.scene.add(t),e.has(`key`)){let t=e.get(`key`).split(`,`).map(Number);this.lights.dir.set(t[0],t[1],t[2]).normalize()}}if(e.has(`sculpt`)){let t=e.get(`sculpt`).split(`,`),n=new Yr(this.models.get(t[0]).geometry(),ap({physical:!0,sheen:.6,sheenColor:0xd8d2dc}));n.position.set(+t[1],+t[2],+t[3]),n.rotation.y=+(t[4]||0),n.scale.setScalar(+(t[5]||1)),n.castShadow=!0,n.receiveShadow=!0,this.scene.add(n),this.focus.set(+t[1],0,+t[3])}if(e.has(`human`)){let t=e.get(`human`).split(`,`),n=Gm(this.models)[t[0]]();n.root.position.set(+t[1],0,+t[2]),n.root.rotation.y=+(t[3]||0),this.scene.add(n.root),Um.stand(n.pose,0),e.has(`hwalk`)&&Um.walk(n.pose,+e.get(`hwalk`),1),e.has(`hshout`)&&Um.shout(n.pose,.3,1),e.has(`hpose`)&&Object.assign(n.pose,JSON.parse(e.get(`hpose`))),n.apply(),this.focus.set(+t[1],0,+t[2]),this.human=n}if(e.has(`mouse`)){let t=e.get(`mouse`).split(`,`).map(Number),n=this.mouse=new xp(this.models,{tier:this.quality.tier});n.addTo(this.scene),n.setDetail(!e.has(`mlo`));let r=t[3]||0,i=Math.sin(r),a=Math.cos(r),o=e.get(`mstate`)||`run`,s=o===`run`||o===`air`||o===`slide`;n.root.rotation.y=r,n.setState(o,.001),n.phase=+(e.get(`mphase`)||0);let c={u:+(e.get(`mu`)||.5),vy:+(e.get(`mvy`)||0),lateral:+(e.get(`mlat`)||0),runRate:0};if(e.has(`mpose`)){let t=JSON.parse(e.get(`mpose`));n.override=e=>Object.assign(e,t)}e.has(`mrest`)&&(n.restPose=!0);for(let e=60;e>=0;e--){let r=s?e*.225:0;n.root.position.set(t[0]-i*r,t[1],t[2]-a*r),n.update(1/60,c)}this.focus.set(t[0],0,t[2])}let t=this.game;if(t&&!e.has(`cam`)&&!e.has(`mouse`)&&!e.has(`human`)&&!e.has(`sculpt`)){if(e.has(`sim`)){let[n,r]=e.get(`sim`).split(`,`).map(Number);t.startRun(e.has(`skipintro`));let i=-1,a=0,o=[];for(let s=0;s<9e3;s++){if(t.ci!==i&&(i=t.ci,o.push(`${(s/60).toFixed(1)}s -> ${t.clip.name}`)),t.fails!==a&&(a=t.fails,o.push(`${(s/60).toFixed(1)}s FAIL ${t.failKind} in ${t.clip.name} at ${(t.clip.s??t.clip.t).toFixed(1)} (${t.failInfo?.hazard?.type})`)),t.state===`results`){o.push(`${(s/60).toFixed(1)}s results cheese=${t.cheese}/${t.pickups.total} fails=${t.fails}`);break}if(t.ci===n&&t.state===`play`&&(t.clip.type===`run`?t.clip.s:t.clip.t)>=r)break;e.has(`nobot`)||this.bot();let c=t.update(1/60)??0;this.ambient.update(c,this.camera.position),this.particles.update(c),this.lights.update(this.focus,c)}window.__log=o,console.log(`SIM `+o.join(` | `))}else if(e.has(`clip`)){t.ui.showTitle(!1),t.state=`play`,t.ci=+e.get(`clip`),t.clip=t.clips[t.ci];let n=+(e.get(`s`)||0),r=Math.min(n-(t.clip.s0||0),+(e.get(`lead`)||26));t.clip.enter(t.clip.type===`run`?n-r:void 0),t.director.cut();let i=(e.get(`act`)||``).split(`;`).filter(Boolean).map(e=>{let[t,n]=e.split(`@`);return{d:t,t:+n,done:!1}}),a=e.has(`auto`),o=t.clip,s=o.type===`run`;for(let r=0;r<9e3&&!((s?o.s>=n:o.t>=n)||t.clip!==o);r++){let r=s?(n-o.s)/o.speed:n-o.t;for(let e of i)!e.done&&r<=e.t&&(e.done=!0,t.onInput(e.d));a&&s&&this.bot();let c=t.update(1/60)??0;if(this.ambient.update(c,this.camera.position),this.particles.update(c),this.lights.update(this.focus,c),t.state!==`play`&&!e.has(`through`))break}}else{t.showTitle();for(let e=0;e<20;e++)t.update(1/60);this.lights.update(this.focus,0),this.gfxMode=this.gfx.selfTest(this.scene,this.camera),this.gfxMode!==`ok`&&(this.quality.s.samples=this.gfx.cfg.samples,console.warn(`graphics fallback:`,this.gfxMode))}}if(e.has(`shot`)){let n=!t||e.has(`cam`)||e.has(`mouse`)||e.has(`human`)||e.has(`sculpt`);for(let e=0;e<(n?90:0);e++)this.studio||this.ambient.update(1/30,this.camera.position),this.particles.update(1/30),this.lights.update(this.focus,1/30);if(n)this.game=null,this.frame(1/60),this.frame(1/60);else{if(e.has(`camo`)){let n=e.get(`camo`).split(`,`).map(Number);this.camera.position.set(n[0],n[1],n[2]),this.camera.lookAt(n[3],n[4],n[5]),this.camera.fov=n[6]||60,this.camera.updateProjectionMatrix(),this.camera.updateMatrixWorld(),this.gfx.look.dof=0;for(let e of t.people)e.skin.visible=!0}this.lights.update(this.focus,0),this.gfx.render(this.scene,this.camera,1/60),this.gfx.render(this.scene,this.camera,1/60)}window.__info={...this.gfx.stats,state:t?.state,s:t?.clip?.s&&+t.clip.s.toFixed(1)},window.__ready=!0;return}let n=performance.now(),r=e=>{let t=Math.min(.05,(e-n)/1e3);n=e,this.quality.tick(t),this.frame(t),requestAnimationFrame(r)};requestAnimationFrame(r)}};window.__app=Qh,Qh.start().catch(e=>{console.error(e);let t=document.getElementById(`boot`);t&&(t.firstElementChild.textContent=`ERROR: `+e.message)});