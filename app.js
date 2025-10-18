const express = require('express');
const axios = require('axios');
const app = express();
const port = 3000; // Или любой порт

// Функция для извлечения Client-ID (
async function getTwitchClientId() {
    try {
        const response = await axios.get('https://www.twitch.tv');
        const html = response.data;
        const match = html.match(/"Client-ID":"(.*?)"/);
        if (match && match[1]) {
            return match[1];
        }
        return 'kimne78kx3ncx6brgo4mv6wki5h1ko'; // Fallback
    } catch (error) {
        console.error('Error extracting Client-ID:', error.message);
        return 'kimne78kx3ncx6brgo4mv6wki5h1ko';
    }
}

// Функция для получения соцсетей (твоя, с минимальными изменениями)
async function getSocialLinks(streamerLogin) {
    const clientId = await getTwitchClientId();
    const gqlUrl = 'https://gql.twitch.tv/gql';
    const query = `
        query {
          user(login: "${streamerLogin}") {
            id
            login
            channel {
              socialMedias {
                title
                url
              }
            }
          }
        }
    `;

    try {
        const response = await axios.post(
            gqlUrl,
            { query },
            {
                headers: {
                    'Client-Id': clientId,
                    'Content-Type': 'application/json',
                },
            }
        );

        const data = response.data.data.user;
        if (!data || !data.channel || !data.channel.socialMedias) {
            return [];
        }

        // Enrich with platform
        const enrichedLinks = data.channel.socialMedias.map((link) => {
            let platform = 'Unknown';
            const url = link.url.toLowerCase();
            if (url.includes('t.me')) platform = 'Telegram';
            else if (url.includes('donationalerts'))
                platform = 'DonationAlerts';
            else if (url.includes('twitter') || url.includes('x.com'))
                platform = 'Twitter/X';
            else if (url.includes('instagram')) platform = 'Instagram';
            else if (url.includes('youtube')) platform = 'YouTube';
            else if (url.includes('tiktok')) platform = 'TikTok';
            else if (url.includes('discord')) platform = 'Discord';
            else if (url.includes('facebook')) platform = 'Facebook';
            else if (url.includes('reddit')) platform = 'Reddit';
            else if (url.includes('vk.com')) platform = 'VK';
            else if (url.includes('steam')) platform = 'Steam';
            return { title: link.title, url: link.url, platform };
        });

        return enrichedLinks;
    } catch (error) {
        console.error(`GQL Error for ${streamerLogin}:`, error.message);
        return [];
    }
}

// Endpoint
app.get('/social', async (req, res) => {
    const username = req.query.username;
    if (!username) {
        return res.status(400).json({ error: 'Username required' });
    }
    const links = await getSocialLinks(username);
    res.json({ username, socialLinks: links });
});

app.listen(port, '0.0.0.0', () => {
    console.log(`API running on http://0.0.0.0:${port}`);
});
