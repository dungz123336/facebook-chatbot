// ===================================
// CHATBOT FACEBOOK MESSENGER - 100% GRATUIT
// ===================================

const express = require('express');
const bodyParser = require('body-parser');
const axios = require('axios');

const app = express();
app.use(bodyParser.json());

// ===================================
// CONFIGURATION - À MODIFIER
// ===================================
const PAGE_ACCESS_TOKEN = 'TON_TOKEN_ICI'; // Token de ta page Facebook
const VERIFY_TOKEN = 'mon_token_secret_123'; // Token de vérification (choisis-en un)
const PORT = process.env.PORT || 3000;

// Base de données simple en mémoire (gratuit)
const users = {};

// ===================================
// DÉTECTION DU GENRE PAR PRÉNOM
// ===================================
const vietnameseMaleNames = [
    'anh', 'minh', 'hoàng', 'hùng', 'tuấn', 'dũng', 'khoa', 'phong', 
    'tùng', 'việt', 'quang', 'đức', 'hải', 'nam', 'long', 'thành',
    'cường', 'bảo', 'tân', 'thịnh', 'huy', 'linh', 'sơn', 'thắng'
];

const vietnameseFemaleNames = [
    'hoa', 'lan', 'mai', 'hương', 'thảo', 'nga', 'trang', 'linh',
    'ngọc', 'thu', 'hằng', 'phương', 'vy', 'nhung', 'tâm', 'quỳnh',
    'châu', 'my', 'anh', 'diệu', 'hiền', 'kim', 'yến', 'như'
];

function detectGender(name) {
    const lowerName = name.toLowerCase().trim();
    
    // Chercher dans les prénoms vietnamiens
    for (let maleName of vietnameseMaleNames) {
        if (lowerName.includes(maleName)) return 'male';
    }
    
    for (let femaleName of vietnameseFemaleNames) {
        if (lowerName.includes(femaleName)) return 'female';
    }
    
    return 'unknown';
}

// ===================================
// TEMPLATES DE CONVERSATION
// ===================================
const conversationTemplates = {
    greeting: {
        male: [
            "Chào anh! 👋 Rất vui được làm quen với anh!",
            "Xin chào anh! Anh có thể cho em biết anh đang quan tâm đến sản phẩm/dịch vụ nào không?",
            "Hi anh! Em có thể giúp gì cho anh hôm nay? 😊"
        ],
        female: [
            "Chào chị! 👋 Rất vui được làm quen với chị!",
            "Xin chào chị! Chị có thể cho em biết chị đang quan tâm đến sản phẩm/dịch vụ nào không?",
            "Hi chị! Em có thể giúp gì cho chị hôm nay? 😊"
        ],
        unknown: [
            "Chào bạn! 👋 Rất vui được làm quen!",
            "Xin chào! Mình có thể giúp gì cho bạn hôm nay? 😊"
        ]
    },
    
    askName: {
        male: [
            "Anh cho em xin tên để em tiện xưng hô nhé! 😊",
            "Anh tên gì ạ? Em lưu thông tin để hỗ trợ anh tốt hơn nhé!"
        ],
        female: [
            "Chị cho em xin tên để em tiện xưng hô nhé! 😊",
            "Chị tên gì ạ? Em lưu thông tin để hỗ trợ chị tốt hơn nhé!"
        ],
        unknown: [
            "Bạn cho mình xin tên để tiện trao đổi nhé! 😊"
        ]
    },
    
    askPhone: {
        male: [
            "Anh cho em xin số điện thoại để em liên hệ tư vấn chi tiết hơn được không ạ? 📱",
            "Để em có thể gửi thông tin và báo giá cho anh, anh vui lòng cho em số điện thoại nhé!",
            "Anh ơi, anh để lại số điện thoại để bên em gọi tư vấn kỹ hơn được không ạ? 🙏"
        ],
        female: [
            "Chị cho em xin số điện thoại để em liên hệ tư vấn chi tiết hơn được không ạ? 📱",
            "Để em có thể gửi thông tin và báo giá cho chị, chị vui lòng cho em số điện thoại nhé!",
            "Chị ơi, chị để lại số điện thoại để bên em gọi tư vấn kỹ hơn được không ạ? 🙏"
        ],
        unknown: [
            "Bạn cho mình xin số điện thoại để tiện liên hệ tư vấn nhé! 📱"
        ]
    },
    
    thankYou: {
        male: [
            "Cảm ơn anh nhiều! 🙏 Em sẽ liên hệ với anh sớm nhất có thể!",
            "Em cảm ơn anh ạ! Team bên em sẽ gọi cho anh trong thời gian sớm nhất! ✨"
        ],
        female: [
            "Cảm ơn chị nhiều! 🙏 Em sẽ liên hệ với chị sớm nhất có thể!",
            "Em cảm ơn chị ạ! Team bên em sẽ gọi cho chị trong thời gian sớm nhất! ✨"
        ],
        unknown: [
            "Cảm ơn bạn! Mình sẽ liên hệ lại sớm nhất! 🙏"
        ]
    }
};

// ===================================
// LOGIQUE DE CONVERSATION
// ===================================
function getRandomResponse(templates, gender = 'unknown') {
    const genderTemplates = templates[gender] || templates['unknown'];
    return genderTemplates[Math.floor(Math.random() * genderTemplates.length)];
}

function analyzeMessage(message, userId) {
    const lowerMessage = message.toLowerCase();
    
    // Détection de numéro de téléphone
    const phoneRegex = /(\+?84|0)\s?[0-9]{9,10}/;
    const phoneMatch = message.match(phoneRegex);
    
    // Détection de nom (patterns vietnamiens)
    const namePatterns = [
        /tên\s+(là|)\s*([a-zA-ZÀ-ỹ\s]+)/i,
        /mình\s+(là|tên|)\s*([a-zA-ZÀ-ỹ\s]+)/i,
        /^([A-ZÀ-Ỹ][a-zà-ỹ]+(\s[A-ZÀ-Ỹ][a-zà-ỹ]+){1,3})$/
    ];
    
    let detectedName = null;
    for (let pattern of namePatterns) {
        const match = message.match(pattern);
        if (match) {
            detectedName = match[2] || match[1];
            break;
        }
    }
    
    return {
        hasPhone: !!phoneMatch,
        phone: phoneMatch ? phoneMatch[0] : null,
        hasName: !!detectedName,
        name: detectedName ? detectedName.trim() : null,
        isGreeting: /^(hi|hello|chào|xin chào|hey)/i.test(lowerMessage),
        isQuestion: /\?/.test(message) || /bao nhiêu|giá|khi nào|ở đâu|như thế nào/i.test(lowerMessage)
    };
}

function generateResponse(userId, message) {
    // Initialiser l'utilisateur s'il n'existe pas
    if (!users[userId]) {
        users[userId] = {
            stage: 'initial',
            name: null,
            gender: 'unknown',
            phone: null,
            messages: []
        };
    }
    
    const user = users[userId];
    user.messages.push(message);
    
    const analysis = analyzeMessage(message, userId);
    
    // Extraire le nom
    if (analysis.hasName && !user.name) {
        user.name = analysis.name;
        user.gender = detectGender(analysis.name);
        user.stage = 'has_name';
    }
    
    // Extraire le téléphone
    if (analysis.hasPhone && !user.phone) {
        user.phone = analysis.phone;
        user.stage = 'completed';
        
        // Sauvegarder les infos (tu peux envoyer à Google Sheets, email, etc.)
        console.log('📞 NOUVEAU LEAD:', {
            name: user.name,
            phone: user.phone,
            gender: user.gender
        });
        
        return getRandomResponse(conversationTemplates.thankYou, user.gender);
    }
    
    // Flux de conversation
    if (user.stage === 'initial') {
        user.stage = 'greeted';
        return getRandomResponse(conversationTemplates.greeting, user.gender);
    }
    
    if (user.stage === 'greeted' && !user.name) {
        return getRandomResponse(conversationTemplates.askName, user.gender);
    }
    
    if (user.stage === 'has_name' && !user.phone) {
        return getRandomResponse(conversationTemplates.askPhone, user.gender);
    }
    
    // Réponses par défaut pour les questions
    if (analysis.isQuestion) {
        const responses = {
            male: "Anh cần thông tin gì cụ thể ạ? Em sẽ tư vấn chi tiết cho anh! 😊",
            female: "Chị cần thông tin gì cụ thể ạ? Em sẽ tư vấn chi tiết cho chị! 😊",
            unknown: "Bạn cần thông tin gì cụ thể? Mình sẽ tư vấn chi tiết! 😊"
        };
        return responses[user.gender];
    }
    
    return "Em hiểu rồi ạ! " + getRandomResponse(conversationTemplates.askPhone, user.gender);
}

// ===================================
// WEBHOOK FACEBOOK
// ===================================

// Vérification du webhook
app.get('/webhook', (req, res) => {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];
    
    if (mode && token === VERIFY_TOKEN) {
        res.status(200).send(challenge);
    } else {
        res.sendStatus(403);
    }
});

// Réception des messages
app.post('/webhook', (req, res) => {
    const body = req.body;
    
    if (body.object === 'page') {
        body.entry.forEach(entry => {
            entry.messaging.forEach(event => {
                if (event.message && event.message.text) {
                    const senderId = event.sender.id;
                    const messageText = event.message.text;
                    
                    // Générer la réponse
                    const response = generateResponse(senderId, messageText);
                    
                    // Envoyer la réponse
                    sendMessage(senderId, response);
                }
            });
        });
        res.sendStatus(200);
    } else {
        res.sendStatus(404);
    }
});

// Fonction pour envoyer un message
async function sendMessage(recipientId, messageText) {
    try {
        await axios.post(
            `https://graph.facebook.com/v18.0/me/messages?access_token=${PAGE_ACCESS_TOKEN}`,
            {
                recipient: { id: recipientId },
                message: { text: messageText }
            }
        );
        console.log('✅ Message envoyé:', messageText);
    } catch (error) {
        console.error('❌ Erreur envoi:', error.response?.data || error.message);
    }
}

// ===================================
// DÉMARRAGE DU SERVEUR
// ===================================
app.listen(PORT, () => {
    console.log(`🤖 Chatbot démarré sur le port ${PORT}`);
    console.log(`📱 Webhook URL: https://TON-DOMAINE/webhook`);
});

// Export pour les tests
module.exports = { app, generateResponse, detectGender };
