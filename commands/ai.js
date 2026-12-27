const { GoogleGenAI } = require('@google/genai');
const ai = new GoogleGenAI({});

module.exports = {
    name: '!ai',
    async execute(message, args) {
        const pertanyaanUser = args.slice(1).join(' ');

        if(!pertanyaanUser){
            return(message.reply('Masukkan pertanyaan! Contoh: **!ai Jelaskan apa itu REST API**'))
        }

        await message.channel.sendTyping();
            try {
                // Gabungkan instruksi singkat langsung ke dalam prompt pertanyaan
                const promptLengkap = `Jawab pertanyaan berikut dengan bahasa Indonesia yang santai, jelas, langsung ke inti, dan singkat (maksimal 2 paragraf pendek).\n\nPertanyaan: ${pertanyaanUser}`;

                const response = await ai.models.generateContent({
                    model: 'gemini-3.5-flash-lite',
                    contents: promptLengkap,
                });

                const jawabanAi = response.text.slice(0, 1950);
                await message.reply(jawabanAi);
            } catch (error) {
                console.error('Error Gemini API:', error);
                await message.reply('Maaf, AI sedang mengalami gangguan saat memproses pertanyaan Anda.');
            }


    }
}