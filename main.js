import * as gfx from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { FirstPersonControls } from 'three/addons/controls/FirstPersonControls.js';

const FPS = 60;
const WORLD_RADIUS = 100;
const SUN_INTENSITY = 5;
const GAME_SPEED = 1 / 60 / 12; // 12-min = half-day
const START = performance.now() / 1000;
const N_TREES = 25;
const HEIGHT = 0.5;
const MOVE_SPD = 3;
const LOOK_SPD = 0.1;

// html handles
const header = document.querySelector("#header");
const newBird = document.querySelector("#newBird");
const about = document.querySelector("#info");

// THREE.js init
const scene = new gfx.Scene();
const camera = new gfx.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const tloader = new gfx.TextureLoader();
const mloader = new GLTFLoader();
const renderer = new gfx.WebGLRenderer({ logarithmicDepthBuffer: true });
renderer.shadowMap.enabled = true;
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// make scene

    // atmo*sphere*
    const atmos_g = new gfx.SphereGeometry(WORLD_RADIUS, 64, 32);
    const atmos_t = tloader.load("textures/sky.png");
    atmos_t.wrapS = gfx.ClampToEdgeWrapping;
    atmos_t.wrapT = gfx.ClampToEdgeWrapping;
    const atmos_m = new gfx.MeshPhongMaterial({ map: atmos_t, shininess: 0, side: gfx.BackSide });
    const atmos = new gfx.Mesh(atmos_g, atmos_m);
    atmos.receiveShadow = true;

    // "plain"
    const ground_g = new gfx.PlaneGeometry(WORLD_RADIUS * 2, WORLD_RADIUS * 2);
    const ground_t = tloader.load("textures/grass.png");
    ground_t.wrapS = gfx.RepeatWrapping;
    ground_t.wrapT = gfx.MirroredRepeatWrapping;
    ground_t.repeat.set(WORLD_RADIUS, WORLD_RADIUS);
    const ground_m = new gfx.MeshPhongMaterial({ map: ground_t, shininess: 5 });
    const ground = new gfx.Mesh(ground_g, ground_m);
    ground.position.set(0, 0, 0);
    ground.rotation.x = -Math.PI / 2;

    // "bedrock"
    const rock_g = new gfx.PlaneGeometry(WORLD_RADIUS * 2, WORLD_RADIUS * 2);
    const rock_m = new gfx.MeshPhongMaterial({ color: 0x404040, shininess: 0, side: gfx.DoubleSide });
    const rock = new gfx.Mesh(rock_g, rock_m);
    rock.position.set(0, -1, 0);
    rock.rotation.x = -Math.PI / 2;
    rock.castShadow = true;

    // trees
    for (let i = 0; i < N_TREES; ++i)
    {
        mloader.load("models/tree.gltf",
            function (gltf)
            {
                gltf.scene.position.y = 0;
                var x = WORLD_RADIUS, z = WORLD_RADIUS;
                while (Math.pow(x, 2) + Math.pow(z, 2) > Math.pow(WORLD_RADIUS, 2))
                {
                    x = 2 * WORLD_RADIUS * Math.random() - WORLD_RADIUS;
                    z = 2 * WORLD_RADIUS * Math.random() - WORLD_RADIUS;
                }
                gltf.scene.position.x = x;
                gltf.scene.position.z = z;
                const size = 0.2 * Math.random();
                const scale3 = new gfx.Vector3(size + 0.05, size + 0.05, size + 0.05);
                gltf.scene.scale.copy(scale3);
                const rot = Math.PI * Math.random();
                const rot3 = new gfx.Vector3(0, rot, 0);
                gltf.scene.rotation.copy(rot3);
                
                gltf.scene.traverse(
                    function (child)
                    {
                        if (child.isMesh) 
                        {
                            child.receiveShadow = true;
                        }
                    }
                );

                scene.add(gltf.scene);

                if (i == (N_TREES - 1))
                {
                    header.classList.add("interact");
                    document.body.removeChild(document.querySelector("#alert"));
                }
            }
        )
    }

    // lighting
    const sun_g = new gfx.SphereGeometry(4, 16, 8);
    const sun_m = new gfx.MeshBasicMaterial({ color: 0xF9D71C });
    const sun = new gfx.Mesh(sun_g, sun_m);
    sun.position.set(WORLD_RADIUS, 0, 0);
    sun.castShadow = false;
    const sunlight = new gfx.PointLight(0xFFFFFF, SUN_INTENSITY);
    sunlight.decay = 0.1;
    sunlight.position.copy(sun.position);
    sunlight.castShadow = true;

    const ambient = new gfx.AmbientLight(0xFFFFFF, 0.05)

    // final setup
    scene.add(atmos, ground, rock, sun, sunlight, ambient);
    camera.position.y = HEIGHT;

        // controls
        const controls = new FirstPersonControls(camera, renderer.domElement);
        controls.movementSpeed = MOVE_SPD;
        controls.lookSpeed = LOOK_SPD;

    

// audio API
let page, entry;
InitAudio();
function InitAudio()
{
    newBird.disabled = true;
    newBird.style.opacity = "0.5";
    newBird.innerHTML = "<p>Fetching...</p>";

    // API call (v3)
    const nPages = 9908;
    const page = Math.floor(Math.random() * nPages) + 1;
    const query = `grp:birds&page=${page}`;
    const xenocanto = `https://www.xeno-canto.org/api/3/recordings?key=c19f3e3f5d8a7cd8fd52b244cecff8391f1d17b2&query=${query}`;
    fetch(xenocanto)
        .then(function(response)
            {
                if (response.ok) return response.json();
                throw new Error("CORS"); 
            })
        .then(function({ recordings }) 
            {
                entry = Math.floor(Math.random() * recordings.length);
                const sample = recordings[entry];
                console.log(sample.file);
                const audio = document.querySelector("audio");
                audio.src = sample.file;
                audio.loop = true;
                audio.play();

                const bird = document.querySelector("#bird");
                bird.textContent = `${sample.en} [${page}][${entry}]`;

                newBird.innerHTML = "<p>New Song</p>";
                newBird.style.opacity = "1";
                newBird.disabled = false;
            })
        .catch(function()
            {
                alert("CORS error in API fetch\nPlease retry with a CORS-unblocking browser extension\n\nGoogle Chrome: \"CORS Unblock\"\nFirefox: \"CORS Everywhere\"");
                newBird.innerHTML = "<p>New Song</p>";
                newBird.style.opacity = "1";
                newBird.disabled = false;
            })
}

// logic
var then = performance.now() / 1000;
let now, time;
function UpdateModel()
{
    now = performance.now() / 1000;
    time = now - then;
    then = now;

    const radians = (now - START) * Math.PI * GAME_SPEED / 2;
    atmos.rotation.z = radians / 2;
    sun.position.set(WORLD_RADIUS * Math.cos(radians), WORLD_RADIUS * Math.sin(radians), 0);
    sunlight.position.copy(sun.position.multiplyScalar(0.95));
}
setInterval(UpdateModel, 1 / FPS);

// input
function UpdateControls({ key })
{
    const valid_keys = "wasdf";
    if (valid_keys.indexOf(key) == -1) return;

    controls.update(time / 2);
    if (camera.position.y != HEIGHT) camera.position.y = HEIGHT;
    if (camera.position.x > WORLD_RADIUS - 1) camera.position.x = WORLD_RADIUS - 1;
    if (camera.position.x < -WORLD_RADIUS + 1) camera.position.x = -WORLD_RADIUS + 1;
    if (camera.position.z > WORLD_RADIUS - 1) camera.position.z = WORLD_RADIUS - 1;
    if (camera.position.z < -WORLD_RADIUS + 1) camera.position.z = -WORLD_RADIUS + 1;
}
window.addEventListener("keydown", UpdateControls);

// html buttons
newBird.addEventListener("click", InitAudio);
about.addEventListener("click",
    function()
    {
        alert("\u00A9Francis Desany 5/2/25\nWUSTL CSE 204A Final Project\n\nMove: WASD\nLook Around: WASDF + Mouse Move")
    }
)

// display
function RenderFrame()
{
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    controls.handleResize();
    renderer.render(scene, camera);
}
renderer.setAnimationLoop(RenderFrame);




