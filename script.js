const suits = ['♠', '♥', '♦', '♣'];
const values = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

const playerHandDiv = document.getElementById('player-hand');
const opponentHandDiv = document.getElementById('opponent-hand');
const communityCardsDiv = document.getElementById('community-cards');
const playerChipsDiv = document.getElementById('player-chips');
const opponentChipsDiv = document.getElementById('opponent-chips');
const potAmountSpan = document.getElementById('pot-amount');
const gameMessageDiv = document.getElementById('game-message');
const betButton = document.getElementById('bet-button');
const checkButton = document.getElementById('check-button');
const foldButton = document.getElementById('fold-button');
const nextHandButton = document.getElementById('next-hand-button');

let deck = [];
let playerHand = [];
let opponentHand = [];
let communityCards = [];
let playerChips = 1000;
let opponentChips = 1000;
let pot = 0;
let gameState = 'pre-deal';
const ANTE = 10;
const BET_AMOUNT = 50;

function createDeck() {
    deck = [];
    for (const suit of suits) {
        for (const value of values) {
            deck.push({ suit, value });
        }
    }
}

function shuffleDeck() {
    for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
    }
}

function dealCard(hand) {
    hand.push(deck.pop());
}

function createCardHTML(card, isHidden = false) {
    if (isHidden) {
        return '<div class="card back"></div>';
    }
    const isRed = card.suit === '♥' || card.suit === '♦';
    return `
        <div class="card ${isRed ? 'red' : ''}">
            <span class="card-value">${card.value}</span>
            <span class="card-suit">${card.suit}</span>
            <span class="card-value bottom">${card.value}</span>
        </div>
    `;
}

function updateUI() {
    playerHandDiv.innerHTML = playerHand.map(card => createCardHTML(card)).join('');
    if (gameState === 'showdown') {
         opponentHandDiv.innerHTML = opponentHand.map(card => createCardHTML(card)).join('');
    } else {
         opponentHandDiv.innerHTML = opponentHand.map(() => createCardHTML({}, true)).join('');
    }
    communityCardsDiv.innerHTML = communityCards.map(card => createCardHTML(card)).join('');
    playerChipsDiv.innerText = `Chips: ${playerChips}`;
    opponentChipsDiv.innerText = `Chips: ${opponentChips}`;
    potAmountSpan.innerText = pot;
}

function updateButtons() {
    const isPlayerTurn = gameState !== 'showdown' && gameState !== 'pre-deal';
    betButton.disabled = !isPlayerTurn;
    checkButton.disabled = !isPlayerTurn;
    foldButton.disabled = !isPlayerTurn;
    nextHandButton.classList.toggle('hidden', gameState !== 'showdown');
    betButton.classList.toggle('hidden', gameState === 'showdown');
    checkButton.classList.toggle('hidden', gameState === 'showdown');
    foldButton.classList.toggle('hidden', gameState === 'showdown');
}

function startNewHand() {
    if(playerChips < ANTE || opponentChips < ANTE) {
        gameMessageDiv.innerText = "Game Over! Not enough chips to play.";
        betButton.disabled = true;
        checkButton.disabled = true;
        foldButton.disabled = true;
        return;
    }

    gameState = 'pre-flop';
    playerHand = [];
    opponentHand = [];
    communityCards = [];
    pot = 0;
    
    playerChips -= ANTE;
    opponentChips -= ANTE;
    pot += ANTE * 2;

    createDeck();
    shuffleDeck();

    dealCard(playerHand);
    dealCard(playerHand);
    dealCard(opponentHand);
    dealCard(opponentHand);

    gameMessageDiv.innerText = "Your turn. Bet or Check?";
    updateUI();
    updateButtons();
}

function advanceGameState() {
    if (gameState === 'pre-flop') {
        gameState = 'flop';
        dealCard(communityCards);
        dealCard(communityCards);
        dealCard(communityCards);
        gameMessageDiv.innerText = "Flop. Your turn.";
    } else if (gameState === 'flop') {
        gameState = 'turn';
        dealCard(communityCards);
        gameMessageDiv.innerText = "Turn. Your turn.";
    } else if (gameState === 'turn') {
        gameState = 'river';
        dealCard(communityCards);
        gameMessageDiv.innerText = "River. Your turn.";
    } else if (gameState === 'river') {
        gameState = 'showdown';
        showdown();
    }
    updateUI();
    updateButtons();
}

betButton.addEventListener('click', () => {
    if (playerChips < BET_AMOUNT) {
        gameMessageDiv.innerText = "Not enough chips to bet.";
        return;
    }
    playerChips -= BET_AMOUNT;
    pot += BET_AMOUNT;
    
    opponentChips -= BET_AMOUNT;
    pot += BET_AMOUNT;

    gameMessageDiv.innerText = `You bet ${BET_AMOUNT}. Opponent calls.`;
    advanceGameState();
});

checkButton.addEventListener('click', () => {
    gameMessageDiv.innerText = "You check. Opponent checks.";
    advanceGameState();
});

foldButton.addEventListener('click', () => {
    gameMessageDiv.innerText = "You fold. Opponent wins the pot.";
    opponentChips += pot;
    gameState = 'showdown';
    updateUI();
    updateButtons();
});

nextHandButton.addEventListener('click', startNewHand);

function getValue(cardValue) {
    if (['J', 'Q', 'K', 'A'].includes(cardValue)) {
        if (cardValue === 'J') return 11;
        if (cardValue === 'Q') return 12;
        if (cardValue === 'K') return 13;
        if (cardValue === 'A') return 14;
    }
    return parseInt(cardValue);
}

function getHandRank(hand) {
    const sevenCards = [...hand, ...communityCards];
    const combinations = getCombinations(sevenCards, 5);
    let bestHand = { rank: 0, name: 'High Card', values: [] };

    for (const combo of combinations) {
        const currentHand = evaluateFiveCardHand(combo);
        if (currentHand.rank > bestHand.rank) {
            bestHand = currentHand;
        } else if (currentHand.rank === bestHand.rank) {
            for (let i = 0; i < currentHand.values.length; i++) {
                if (currentHand.values[i] > bestHand.values[i]) {
                    bestHand = currentHand;
                    break;
                }
                if(currentHand.values[i] < bestHand.values[i]) {
                    break;
                }
            }
        }
    }
    return bestHand;
}

function evaluateFiveCardHand(hand) {
    const sortedValues = hand.map(c => getValue(c.value)).sort((a, b) => b - a);
    const suits = hand.map(c => c.suit);
    const isFlush = new Set(suits).size === 1;
    const isStraight = sortedValues.every((v, i) => i === 0 || sortedValues[i-1] - 1 === v) || 
                       JSON.stringify(sortedValues) === JSON.stringify([14, 5, 4, 3, 2]);
    
    if (isStraight && isFlush && sortedValues[0] === 14) return { rank: 9, name: 'Royal Flush', values: sortedValues };
    if (isStraight && isFlush) return { rank: 8, name: 'Straight Flush', values: sortedValues };

    const counts = sortedValues.reduce((acc, v) => ({ ...acc, [v]: (acc[v] || 0) + 1 }), {});
    const valueCounts = Object.values(counts).sort((a, b) => b - a);
    const keys = Object.keys(counts).map(Number).sort((a, b) => b - a);
    const sortedKeysByCount = keys.sort((a, b) => counts[b] - counts[a] || b - a);

    if (valueCounts[0] === 4) return { rank: 7, name: 'Four of a Kind', values: sortedKeysByCount };
    if (valueCounts[0] === 3 && valueCounts[1] === 2) return { rank: 6, name: 'Full House', values: sortedKeysByCount };
    if (isFlush) return { rank: 5, name: 'Flush', values: sortedValues };
    if (isStraight) return { rank: 4, name: 'Straight', values: sortedValues };
    if (valueCounts[0] === 3) return { rank: 3, name: 'Three of a Kind', values: sortedKeysByCount };
    if (valueCounts[0] === 2 && valueCounts[1] === 2) return { rank: 2, name: 'Two Pair', values: sortedKeysByCount };
    if (valueCounts[0] === 2) return { rank: 1, name: 'One Pair', values: sortedKeysByCount };

    return { rank: 0, name: 'High Card', values: sortedValues };
}

function getCombinations(arr, k) {
    const result = [];
    function combine(current, start) {
        if (current.length === k) {
            result.push([...current]);
            return;
        }
        for (let i = start; i < arr.length; i++) {
            current.push(arr[i]);
            combine(current, i + 1);
            current.pop();
        }
    }
    combine([], 0);
    return result;
}

function showdown() {
    const playerBestHand = getHandRank(playerHand);
    const opponentBestHand = getHandRank(opponentHand);

    let message = `Player has ${playerBestHand.name}. Opponent has ${opponentBestHand.name}. `;
    if (playerBestHand.rank > opponentBestHand.rank) {
        message += "Player wins!";
        playerChips += pot;
    } else if (opponentBestHand.rank > playerBestHand.rank) {
        message += "Opponent wins!";
        opponentChips += pot;
    } else {
        let winnerFound = false;
        for (let i = 0; i < playerBestHand.values.length; i++) {
            if (playerBestHand.values[i] > opponentBestHand.values[i]) {
                message += "Player wins with a higher kicker!";
                playerChips += pot;
                winnerFound = true;
                break;
            }
            if (opponentBestHand.values[i] > playerBestHand.values[i]) {
                message += "Opponent wins with a higher kicker!";
                opponentChips += pot;
                winnerFound = true;
                break;
            }
        }
        if (!winnerFound) {
            message += "It's a tie! The pot is split.";
            playerChips += pot / 2;
            opponentChips += pot / 2;
        }
    }
    
    gameState = 'showdown';
    gameMessageDiv.innerText = message;
    updateUI();
    updateButtons();
}

startNewHand();
