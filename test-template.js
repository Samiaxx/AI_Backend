// test-template.js
async function testTemplate() {
    console.log("Requesting a project template...");
    
    const response = await fetch('http://localhost:5000/gemini/template', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            prompt: "Create a simple To-Do List app in React"
        })
    });
    
    const data = await response.json();
    console.log("\n--- API RESPONSE ---");
    console.log(JSON.stringify(data, null, 2));
}

testTemplate();