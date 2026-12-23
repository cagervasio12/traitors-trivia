const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, "public")));

// Leaderboard: array of { name, time } in finish order
const leaderboard = [];

// Track connected players
const players = {};

io.on("connection", (socket) => {
  console.log("Player connected:", socket.id);

  socket.on("join", (name) => {
    players[socket.id] = { name, joinedAt: Date.now() };
    console.log(`${name} joined the game`);
    // Send current leaderboard to the new player
    socket.emit("leaderboard", leaderboard);
  });

  socket.on("submit", (data) => {
    const player = players[socket.id];
    if (!player) return;

    // data.answers is an object: { factIndex: personName }
    const facts = getFacts();
    let correct = 0;
    for (let i = 0; i < facts.length; i++) {
      if (data.answers[i] === facts[i].person) {
        correct++;
      }
    }

    if (correct === facts.length) {
      // Check if already on leaderboard
      const alreadyFinished = leaderboard.some(
        (entry) => entry.name === player.name
      );
      if (!alreadyFinished) {
        const elapsed = Math.round((Date.now() - player.joinedAt) / 1000);
        leaderboard.push({ name: player.name, time: elapsed });
        // Broadcast updated leaderboard to everyone
        io.emit("leaderboard", leaderboard);
      }
      socket.emit("result", { success: true, correct, total: facts.length });
    } else {
      socket.emit("result", {
        success: false,
        correct,
        total: facts.length,
        wrong: facts.length - correct,
      });
    }
  });

  socket.on("disconnect", () => {
    const player = players[socket.id];
    if (player) {
      console.log(`${player.name} disconnected`);
      delete players[socket.id];
    }
  });
});

function getFacts() {
  return [
    { person: "Sue Aber", fact: "I discovered that I could swim." },
    {
      person: "Lauren Gervasio",
      fact: "My 5th grade teacher\u2019s name was Mrs. Reese.",
    },
    { person: "Lexi Gervasio", fact: "I had a crush on Ben Dichira." },
    {
      person: "Katherine LiBrizzi",
      fact: "I dropped my drawls and peed in the front yard once because I got dared.",
    },
    {
      person: "Johnathan Edward Schlief",
      fact: "I got smacked in the face with a golf club and had to get stitches right next to my eye.",
    },
    {
      person: "Jen LiBrizzi",
      fact: "I watched one of my babies graduate!",
    },
    {
      person: "Linda Aber",
      fact: "I\u2019m proud of growing my ability to listen intently.",
    },
    {
      person: "Nicole Gervasio",
      fact: "My favorite snack was a lunchable brownie set.",
    },
    {
      person: "Vince LiBrizzi",
      fact: "I\u2019m looking forward to getting closer to retirement and getting a Lexus.",
    },
    { person: "Manuel Vera", fact: "I loved The Wiggles." },
    {
      person: "Elissa LiBrizzi",
      fact: "I was very proud of my dinosaur costume I made for the book parade at school.",
    },
    {
      person: "Gerry Aber",
      fact: "I got my first of three Big Wheels.",
    },
    {
      person: "Christopher Gervasio",
      fact: "I successfully learned how to feed a new human.",
    },
  ];
}

// API endpoint to get facts (without answers) and people list
app.get("/api/game", (req, res) => {
  const facts = getFacts();
  // Send shuffled facts and shuffled people separately
  const shuffledFacts = [...facts]
    .sort(() => Math.random() - 0.5)
    .map((f, i) => ({ index: i, fact: f.fact, originalIndex: facts.indexOf(f) }));
  const people = [...new Set(facts.map((f) => f.person))].sort(
    () => Math.random() - 0.5
  );

  // Map so client knows fact indices but not answers
  const clientFacts = shuffledFacts.map((f) => ({
    displayIndex: f.index,
    fact: f.fact,
    originalIndex: f.originalIndex,
  }));

  res.json({ facts: clientFacts, people });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Castle Archives running on port ${PORT}`);
});
