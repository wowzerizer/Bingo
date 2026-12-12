import os
import requests
from dotenv import load_dotenv

# Load the Elevenlabs settings from the .env file
load_dotenv()

ELEVENLABS_API_KEY = os.getenv("ELEVENLABS_API_KEY")
ELEVENLABS_VOICE_ID = os.getenv("ELEVENLABS_VOICE_ID")

# Directory to save audio files
OUTPUT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets", "audio")

# Bingo numbers mapping
BINGO_RANGES = {
    "B": range(1, 16),    # B 1-15
    "I": range(16, 31),   # I 16-30
    "N": range(31, 46),   # N 31-45
    "G": range(46, 61),   # G 46-60
    "O": range(61, 76)    # O 61-75
}

ONES = [
    "", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine",
    "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen",
    "seventeen", "eighteen", "nineteen"
]
TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy"]

def number_to_words(number):
    """Spell out a bingo number (1-75)."""
    if number < 20:
        return ONES[number]
    tens, ones = divmod(number, 10)
    return f"{TENS[tens]}-{ONES[ones]}" if ones else TENS[tens]

def generate_audio_file(letter, number):
    """Generate audio for a bingo call and save it locally."""
    text = f"{letter}, {number_to_words(number)}."
    output_file = os.path.join(OUTPUT_DIR, f"{letter}{number}.mp3")

    # Elevenlabs API endpoint
    url = f"https://api.elevenlabs.io/v1/text-to-speech/{ELEVENLABS_VOICE_ID}"

    # API request payload
    payload = {
        "text": text,
        "voice_settings": {
            "stability": 0.75,
            "similarity_boost": 0.85,
            "speed": 0.75
        }
    }

    headers = {
        "xi-api-key": ELEVENLABS_API_KEY,
        "Content-Type": "application/json"
    }

    # Make the API request
    response = requests.post(url, json=payload, headers=headers)

    if response.status_code == 200:
        # Save the audio file
        with open(output_file, "wb") as f:
            f.write(response.content)
        print(f"Saved: {output_file}")
    else:
        print(f"Error generating audio for {text}: {response.text}")

def main():
    if not ELEVENLABS_API_KEY or not ELEVENLABS_VOICE_ID:
        raise SystemExit("Set ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID in your .env file.")

    # Ensure output directory exists
    os.makedirs(OUTPUT_DIR, exist_ok=True)

    # Loop through bingo letters and their respective number ranges
    for letter, number_range in BINGO_RANGES.items():
        for number in number_range:
            generate_audio_file(letter, number)

if __name__ == "__main__":
    main()
