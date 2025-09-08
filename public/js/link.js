// --- Canvas Background Animation ---
const colors = ["#2196f3", "#ffd700"];
const canvas = document.getElementById("bg-canvas");
const ctx = canvas.getContext("2d");
let particles = [];
let mouse = { x: window.innerWidth / 2, y: window.innerHeight / 2 };

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

function randomBetween(a, b) {
    return a + Math.random() * (b - a);
}

function createParticles(count) {
    particles = [];
    for (let i = 0; i < count; i++) {
        particles.push({
            x: randomBetween(0, canvas.width),
            y: randomBetween(0, canvas.height),
            r: randomBetween(20, 60),
            color: colors[Math.floor(Math.random() * colors.length)],
            dx: randomBetween(-0.5, 0.5),
            dy: randomBetween(-0.5, 0.5),
            baseR: 0
        });
    }
    particles.forEach(p => p.baseR = p.r);
}
createParticles(30);

canvas.addEventListener("mousemove", function(e) {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
});

function animate() {
    ctx.fillStyle = "#111";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (let p of particles) {
        let dist = Math.hypot(p.x - mouse.x, p.y - mouse.y);
        if (dist < 120) {
            p.r = Math.min(p.baseR * 1.7, p.r + 1);
        } else {
            p.r = Math.max(p.baseR, p.r - 0.5);
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = 0.45;
        ctx.fill();
        ctx.globalAlpha = 1;
        p.x += p.dx;
        p.y += p.dy;
        if (p.x < p.r || p.x > canvas.width - p.r) p.dx *= -1;
        if (p.y < p.r || p.y > canvas.height - p.r) p.dy *= -1;
    }
    requestAnimationFrame(animate);
}
animate();

// --- Rainbow Text Animation ---
function animateRainbowText() {
    const elements = Array.from(document.querySelectorAll('.rainbow-text'));
    const now = performance.now();
    const period = 6000;
    const offsetStep = 300;
    elements.forEach((el, i) => {
        const t = ((now + i * offsetStep) % period) / period;
        const hue = Math.floor(t * 360);
        el.style.color = `hsl(${hue}, 100%, 70%)`;
    });
    requestAnimationFrame(animateRainbowText);
}
animateRainbowText();

// --- Account Linking Logic ---
let version = null;
let username = "";
let checkInterval = null;
let websiteUserId = "user123"; // In a real app, get this from your auth system

// Event listeners
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('startLinkingBtn').addEventListener('click', startLinkingProcess);
    document.getElementById('copyTpaButton').addEventListener('click', copyTpaCommand);
});

function chooseVersion(ver) {
    version = ver;
    document.getElementById("usernameInputSection").classList.remove("hidden");
    document.getElementById("dotPrefix").classList.toggle("hidden", ver !== "bedrock");
    document.getElementById("javaBtn").classList.toggle("selected", ver === "java");
    document.getElementById("bedrockBtn").classList.toggle("selected", ver === "bedrock");
}

function copyTpaCommand() {
    const tpaCommand = document.getElementById("tpaCommand").textContent;
    navigator.clipboard.writeText(tpaCommand).then(() => {
        handleCopyButton(document.getElementById("copyTpaButton"));
    });
}

function handleCopyButton(btn) {
    const originalText = btn.textContent;
    btn.textContent = "Copied!";
    btn.classList.add("copied");
    setTimeout(() => {
        btn.textContent = originalText;
        btn.classList.remove("copied");
    }, 1200);
}

function normalizeUsername(rawUsername, isBedrock) {
    const clean = rawUsername.replace(/^\.*/, "");
    return isBedrock ? `.${clean}` : clean;
}

async function startLinkingProcess() {
    const rawInput = document.getElementById("usernameInput").value.trim();
    if (!rawInput) {
        alert("Please enter your username.");
        return;
    }

    username = normalizeUsername(rawInput, version === "bedrock");
    
    // Show loading state
    const submitBtn = document.getElementById('startLinkingBtn');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = "Loading...";
    submitBtn.disabled = true;

    try {
        const res = await fetch("/api/start-link", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ 
                websiteUserId, 
                minecraftUsername: username,
                isBedrock: version === "bedrock"
            })
        });

        if (!res.ok) {
            const errorData = await res.json();
            throw new Error(errorData.error || 'Server responded with an error.');
        }
        
        const data = await res.json();
        const tpaCommand = `/tpa ${data.verificationBot}`;
        
        document.getElementById("tpaCommand").textContent = tpaCommand;
        document.getElementById("usernameSection").classList.add("hidden");
        document.getElementById("tpaSection").classList.remove("hidden");
        
        // Start checking for link status
        checkAuthenticationLoop();

    } catch (error) {
        console.error("Error starting link process:", error);
        alert("Could not start the linking process: " + error.message);
    } finally {
        // Reset button state
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
    }
}

async function checkAuthenticationLoop() {
    if (checkInterval) clearInterval(checkInterval);

    checkInterval = setInterval(async () => {
        try {
            const res = await fetch(`/api/check-link?websiteUserId=${websiteUserId}`);
            const data = await res.json();

            if (data.linked) {
                clearInterval(checkInterval);
                document.getElementById("tpaSection").classList.add("hidden");
                document.getElementById("successSection").classList.remove("hidden");
                
                // Set a cookie to remember the link
                document.cookie = `minecraft_username=${username}; path=/; max-age=31536000`;
                
                setTimeout(() => {
                    window.location.href = "/"; // Redirect to homepage
                }, 3000);
            }
        } catch (error) {
            console.error("Error checking link status:", error);
        }
    }, 2000); // Check every 2 seconds
    
    // Timeout after 10 minutes
    setTimeout(() => {
        if (checkInterval) {
            clearInterval(checkInterval);
            document.getElementById("linkStatus").textContent = "Verification timed out. Please try again.";
            document.getElementById("linkStatus").style.color = "#ff4444";
        }
    }, 600000); // 10 minutes
}
