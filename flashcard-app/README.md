In this week's coding challenge, I was tasked with building a browser-based Flashcard Study App in 2 hours. Due to the fact that HTML, CSS and JS features (modals, animations, keyboard accessibility, data persistence) could be time-consuming, I was able to leverage AI coding assistants (GitHub Copilot, Windsurf, Cursor) to move faster while actively reviewing and refining AI output. 

1. Where AI saved time.
In just about a minute, the AI assistant was able to generate the full app, providing an initial design as well as the starter code for the HTML, CSS and relevant JavaScript functionality. 

2. At least one AI bug you identified and how you fixed it.
I identified a bug within the card flip animation whereby the flip action was being performed but the text appeared mirrored. To fix this bug, I utilized the AI assistant who discovered that the error was structural and that the flashcard element was missing a required parent wrapper. Placing it in a div with the class name "flashcard-wrap" fixed the bug.  

3. A code snippet you refactored for clarity.
The initial AI generated code for the flipCard function was three separate statements updating state and the DOM individually. It was refactored to the following:

function flipCard() {
  isFlipped = !isFlipped;
  document.getElementById('flashcard').classList.toggle('flipped', isFlipped);
  document.getElementById('sr-buttons').hidden = !isFlipped;
}

4. One accessibility improvement you added.
The flashcard div in study mode was made keyboard accessible by adding role="button", tabindex="0" and aria-label="Flashcard - press Space or Enter to flip". 

5. What prompt changes improved AI output.
My past experiences interacting with AI tools have taught me the importance of writing explicit prompts. Generic prompts produced generalized responses that were inefficient and missed the intended goal. Prompts that were incremental and addressed one goal at a time were more effective and less error prone. 