from flask import Flask, request, jsonify
import random

app = Flask(__name__)

@app.route("/generate-question", methods=["POST"])
def generate_question():
    data = request.json
    topic = data.get("topic")

    questions = [
        f"Explain {topic} in detail.",
        f"What are the advantages of {topic}?",
        f"Describe real-world applications of {topic}.",
        f"Write short note on {topic}."
    ]

    return jsonify({
        "question": random.choice(questions)
    })

@app.route("/analyze-notes", methods=["POST"])
def analyze_notes():
    data = request.json
    text = data.get("text")

    word_count = len(text.split())
    
    return jsonify({
        "word_count": word_count,
        "summary": text[:200] + "..."
    })

app.run(port=5000)