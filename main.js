const carCanvas=document.getElementById("carCanvas");
const networkCanvas=document.getElementById("networkCanvas");

// Research Upgrade: Dynamic Init
const container = document.querySelector(".simulation-panel");
carCanvas.width = container.clientWidth;
carCanvas.height = container.clientHeight - 60; // adjust for header

const carCtx = carCanvas.getContext("2d");
const networkCtx = networkCanvas.getContext("2d");

// --- Research Upgrade: Chart ---
const chartCanvas = document.getElementById("chartCanvas");
chartCanvas.width = 300;
chartCanvas.height = 100;
const chart = new Chart(chartCanvas, "Max Distance vs Gen");
// -------------------------------

const road=new Road(carCanvas.width/2,carCanvas.width*0.9);

const N=500; // Increased to 500 for massive parallel search
let cars=generateCars(N);
let bestCar=cars[0];

// --- Research Upgrade: Genetic Algorithm (Crossover) ---
if(localStorage.getItem("bestBrain")){
    // Load the best brain
    let bestBrain = JSON.parse(localStorage.getItem("bestBrain"));
    
    for(let i=0;i<cars.length;i++){
        cars[i].brain = JSON.parse(localStorage.getItem("bestBrain"));
        
        if(i!=0){
            // Research Tuning: Mutation rate 0.2 (exploration)
            NeuralNetwork.mutate(cars[i].brain, 0.2);
        }
    }
}
// -------------------------------------------------------

// --- Research Upgrade: Speed Control ---
const speedSlider = document.getElementById("speedSlider");
const speedDisplay = document.getElementById("speedDisplay");

let traffic=[
    new Car(road.getLaneCenter(1),-100,30,50,"DUMMY",2,getRandomColor()),
    new Car(road.getLaneCenter(0),-300,30,50,"DUMMY",2,getRandomColor()),
    new Car(road.getLaneCenter(2),-300,30,50,"DUMMY",2,getRandomColor()),
    new Car(road.getLaneCenter(0),-500,30,50,"DUMMY",2,getRandomColor()),
    new Car(road.getLaneCenter(1),-500,30,50,"DUMMY",2,getRandomColor()),
    new Car(road.getLaneCenter(1),-700,30,50,"DUMMY",2,getRandomColor()),
    new Car(road.getLaneCenter(2),-700,30,50,"DUMMY",2,getRandomColor()),
];

animate();

function save(){
    localStorage.setItem("bestBrain",
        JSON.stringify(bestCar.brain));
}

function discard(){
    localStorage.removeItem("bestBrain");
}

function generateCars(N){
    const cars=[];
    for(let i=1;i<=N;i++){
        cars.push(new Car(road.getLaneCenter(1),100,30,50,"AI"));
    }
    return cars;
}

function animate(time){
    // Update Slider Display
    const simSpeed = parseInt(speedSlider.value);
    speedDisplay.innerText = simSpeed + "x";

    // Run physics loop N times per frame
    for(let k=0; k<simSpeed; k++){
        for(let i=0;i<traffic.length;i++){
            traffic[i].update(road.borders,[]);
        }
        for(let i=0;i<cars.length;i++){
            cars[i].update(road.borders,traffic);
        }
        bestCar=cars.find(
            c=>c.y==Math.min(
                ...cars.map(c=>c.y)
            ));

        // --- Research Upgrade: Procedural Traffic ---
        const lastTraffic = traffic[traffic.length-1];
        if(bestCar.y < lastTraffic.y + 1000){ // If we are getting close to the end of known traffic
            // Spawn new traffic ahead
            const nextY = lastTraffic.y - 300 - Math.random()*300;
            const lane = Math.floor(Math.random()*road.laneCount);
            traffic.push(new Car(road.getLaneCenter(lane), nextY, 30, 50, "DUMMY", 2, getRandomColor()));
            
            // Clean up old traffic to save memory
            if(traffic.length > 20){
                traffic.shift(); 
            }
        }
        // -------------------------------------------

        // --- Research Upgrade: Auto-Next Gen ---
        if(cars.every(c=>c.damaged)){
             save();
             // Push best fitness to chart
             let history = JSON.parse(localStorage.getItem("chartData")) || [];
             history.push(Math.abs(bestCar.y));
             localStorage.setItem("chartData", JSON.stringify(history));
             
             location.reload();
             // Break loop to avoid updates after reload
             return; 
        }
        // ---------------------------------------
    }

    // --- Research Upgrade: Responsive Resize ---
    // The canvas is now in a container, so we fit the container, not the window
    const container = document.querySelector(".simulation-panel");
    // carCanvas.height = window.innerHeight; // OLD
    carCanvas.height = container.clientHeight - 60; // adjust for header
    carCanvas.width = container.clientWidth;
    
    // networkCanvas.height = window.innerHeight; // OLD - Fixed size in CSS now
    // ------------------------------------------

    carCtx.save();
    carCtx.translate(0,-bestCar.y+carCanvas.height*0.7);

    road.draw(carCtx);
    for(let i=0;i<traffic.length;i++){
        traffic[i].draw(carCtx);
    }
    carCtx.globalAlpha=0.2;
    for(let i=0;i<cars.length;i++){
        cars[i].draw(carCtx);
    }
    carCtx.globalAlpha=1;
    bestCar.draw(carCtx,true);

    carCtx.restore();

    networkCtx.lineDashOffset=-time/50;
    Visualizer.drawNetwork(networkCtx,bestCar.brain);
    
    // Auto-Next Gen logic moved inside physics loop for speed accuracy
    
    requestAnimationFrame(animate);
}

// Restore Chart & Update HUD
const history = JSON.parse(localStorage.getItem("chartData")) || [];
history.forEach(h => chart.push(h));
document.getElementById("genDisplay").innerText = history.length + 1; // Update Gen Count