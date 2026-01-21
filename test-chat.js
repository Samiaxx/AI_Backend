// test-chat.js
async function testChat() {
    const response = await fetch('http://localhost:5000/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            contents: [{
                role: "user",
                parts: [{ text: "Hello! explain quantum computing in one sentence." }]
            }]
        })
    });
    
    const data = await response.json();
    console.log("AI Response:", data);
}

testChat();