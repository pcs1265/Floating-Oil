
const MAX_PARTICLES = 10000;


class Bowl {
    constructor(texture){
        this.radius;
        this.centerX;
        this.centerY;
        this.texture = texture;
        this.particles = [];
        this.spatialGrid = new Map();
    }
    
    setup(stageWidth, stageHeight, bowlSize, oilRatio){
        this.radius = Math.min(stageHeight / (3), stageWidth / (3));
        this.density = (320 / this.radius) * bowlSize;
        const particleGap = 12 / this.density;

        this.centerX = stageWidth / (2);
        this.centerY = stageHeight / (2);

        let particlePos = this.dotPos(particleGap, oilRatio);


        for(let i = 0; i < particlePos.length; i++){
            const item = new Particle(particlePos[i], this.texture, this.density);
            this.particles.push(item);
        }
        return this.particles;
    }
    
    dotPos(density, oilRatio){
        const lowBoundX = this.radius - this.centerX;
        const highBoundX = this.radius + this.centerX;
        const lowBoundY = this.radius - this.centerY;
        const highBoundY = this.radius + this.centerY;

        const particles = [];
        let totalParticles = 0;
        for(let height = lowBoundY; height < highBoundY; height += density){
            if(totalParticles > MAX_PARTICLES){
                break;
            }
            for(let width = lowBoundX; width < highBoundX; width += density){
                const dx = this.centerX - width;
                const dy = this.centerY - height;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist <= this.radius){
                    particles.push({
                        x : width,
                        y : height,
                        type : 1,
                    });
                    totalParticles++;
                }
            }
        }
        let total_oil = Math.round(totalParticles * oilRatio);
        for(let i = 0; i < total_oil; i++){
            const item = particles[Math.floor(Math.random() * particles.length)];
            if (item.type == 0){
                i--;
            }else{
                item.type = 0;
            }
        }

        document.getElementById('particle_indicator').innerHTML = totalParticles;

        return particles;
    }

    resize(stageWidth, stageHeight){
        this.stageWidth = stageWidth;
        this.stageHeight = stageHeight;
        const centerX_old = this.centerX;
        const centerY_old = this.centerY;
        const centerX_new = stageWidth / 2;
        const centerY_new = stageHeight / 2;
        this.centerX = centerX_new;
        this.centerY = centerY_new;

        for(let i = 0; i< this.particles.length; i++){
            const item = this.particles[i];
            item.x = item.x - centerX_old + centerX_new;
            item.y = item.y - centerY_old + centerY_new;
        }
    }


    simulateAll(pointer, friction){
        this.simulateFinger(pointer);
        this.simulateRepulsive();
        this.simulateBarrier();
        this.moveParticles(friction);
    }
    
    simulateFinger(pointer){
        if(pointer.active){
            const particlesLength = this.particles.length;
            const pointerRadius = pointer.radius;
            const pointerX = pointer.x;
            const pointerY = pointer.y;
            const pointerType = pointer.type;

            for(let i = 0; i < particlesLength ; i++){
                const item = this.particles[i];
                if(item.type != pointerType){
                    continue;
                }

                const dx = pointerX - item.x;
                const dy = pointerY - item.y;
                const minDist = item.radius + pointerRadius;
                const distSq = dx * dx + dy * dy;
                
                if(pointerType == 0){
                    if(distSq < minDist * minDist){
                        const ax = dx * 0.3;
                        const ay = dy * 0.3;
                        item.vx += ax / 2;
                        item.vy += ay / 2;
                    }
                }else if(pointerType == 1){
                    const waterMinDist = minDist * 2;

                    if(distSq < waterMinDist * waterMinDist){
                        const ax = dx * 0.2;
                        const ay = dy * 0.2;
                        item.vx += ax / 5;
                        item.vy += ay / 5;
                    }
                }
            }
        }
    }
    
    simulateRepulsive(){
        const particlesLength = this.particles.length;
        const particleRadius = this.particles[0].radius;
        const minDist_strong = 4 * particleRadius;
        const minDist_normal = 2 * particleRadius;
        const minDistStrongSq = minDist_strong * minDist_strong;
        const minDistNormalSq = minDist_normal * minDist_normal;
        const grid = this.spatialGrid;
        const cellSize = minDist_strong;
    
        grid.clear();

        for(let i = 0; i < particlesLength; i++){
            const item = this.particles[i];
            const cellX = Math.floor(item.x / cellSize);
            const cellY = Math.floor(item.y / cellSize);
            const key = cellX + ',' + cellY;
            let cell = grid.get(key);

            if(cell == null){
                cell = [];
                grid.set(key, cell);
            }

            cell.push(i);
        }

        for(let i = 0; i < particlesLength; i++){
            const item = this.particles[i];
            const cellX = Math.floor(item.x / cellSize);
            const cellY = Math.floor(item.y / cellSize);

            for(let y = cellY - 1; y <= cellY + 1; y++){
                for(let x = cellX - 1; x <= cellX + 1; x++){
                    const cell = grid.get(x + ',' + y);
                    if(cell == null){
                        continue;
                    }

                    for(let cellIndex = 0; cellIndex < cell.length; cellIndex++){
                        const j = cell[cellIndex];
                        if(j <= i){
                            continue;
                        }

                        const item2 = this.particles[j];
                        const dx_between_dots = item.x - item2.x;
                        const dy_between_dots = item.y - item2.y;
                        const distSq = dx_between_dots * dx_between_dots + dy_between_dots * dy_between_dots;
                        const sameType = item.type == item2.type;
                        const minDist = sameType ? minDist_normal : minDist_strong;
                        const minDistSq = sameType ? minDistNormalSq : minDistStrongSq;

                        if(distSq > 0 && distSq < minDistSq){
                            const force = (minDist / Math.sqrt(distSq) - 1) / 5;
                            const ax = dx_between_dots * force;
                            const ay = dy_between_dots * force;
                            item.vx += ax;
                            item.vy += ay;
                            item2.vx -= ax;
                            item2.vy -= ay;
                        }
                    }
                }
            }
        }
    }
    
    simulateBarrier(){
        const particlesLength = this.particles.length;
    
        for(let i = 0; i< particlesLength; i++){
            const item = this.particles[i];
            const dx = this.centerX - item.x;
            const dy = this.centerY - item.y;
            const maxDist = this.radius;
            const distSq = dx * dx + dy * dy;
    
            if(distSq > maxDist * maxDist){
                const force = maxDist / Math.sqrt(distSq) - 1;
                const ax = dx * force;
                const ay = dy * force;
                item.vx -= ax;
                item.vy -= ay;
            }
        }
    }
    
    moveParticles(friction){
        const particlesLength = this.particles.length;
    
        for(let i = 0; i< particlesLength; i++){
            const item = this.particles[i];
            item.vx *= friction;
            item.vy *= friction;
            item.x += item.vx;
            item.y += item.vy;
        }
    }
}
