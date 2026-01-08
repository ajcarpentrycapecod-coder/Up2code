require('dotenv').config({ path: require('path').join(__dirname, '.env') });

const fs = require('fs');
const path = require('path');

console.log('🔍 DIAGNÓSTICO DA CONFIGURAÇÃO DO GEMINI\n');
console.log('='.repeat(50));

// 1. Verificar se o arquivo .env existe
const envPath = path.join(__dirname, '.env');
console.log('\n1. Verificando arquivo .env...');
if (fs.existsSync(envPath)) {
  console.log('   ✅ Arquivo .env encontrado em:', envPath);
  
  // Ler conteúdo (sem mostrar valores sensíveis)
  const envContent = fs.readFileSync(envPath, 'utf8');
  const hasGeminiKey = envContent.includes('GEMINI_API_KEY');
  
  if (hasGeminiKey) {
    const lines = envContent.split('\n');
    const geminiLine = lines.find(line => line.trim().startsWith('GEMINI_API_KEY='));
    if (geminiLine) {
      const keyValue = geminiLine.split('=')[1]?.trim();
      if (keyValue && keyValue.length > 0) {
        console.log('   ✅ GEMINI_API_KEY encontrada no arquivo');
        console.log('   📏 Tamanho da chave:', keyValue.length, 'caracteres');
        console.log('   🔑 Primeiros 10 caracteres:', keyValue.substring(0, 10) + '...');
      } else {
        console.log('   ⚠️ GEMINI_API_KEY encontrada mas está vazia');
      }
    }
  } else {
    console.log('   ❌ GEMINI_API_KEY NÃO encontrada no arquivo .env');
    console.log('   💡 Adicione a linha: GEMINI_API_KEY=sua-chave-aqui');
  }
} else {
  console.log('   ❌ Arquivo .env NÃO encontrado em:', envPath);
  console.log('   💡 Crie o arquivo .env na pasta server/');
}

// 2. Verificar variáveis de ambiente carregadas
console.log('\n2. Verificando variáveis de ambiente carregadas...');
const apiKey = process.env.GEMINI_API_KEY;
if (apiKey) {
  console.log('   ✅ GEMINI_API_KEY carregada no process.env');
  console.log('   📏 Tamanho:', apiKey.length, 'caracteres');
} else {
  console.log('   ❌ GEMINI_API_KEY NÃO está no process.env');
  console.log('   💡 Reinicie o servidor após adicionar a chave no .env');
}

// 3. Testar inicialização do cliente Gemini
console.log('\n3. Testando inicialização do cliente Gemini...');
if (apiKey) {
  try {
    const { GoogleGenerativeAI } = require('@google/generative-ai');
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    console.log('   ✅ Cliente Gemini inicializado com sucesso');
    
    // 4. Testar chamada à API
    console.log('\n4. Testando chamada à API do Gemini...');
    model.generateContent('Responda apenas: OK')
      .then(result => {
        const response = result.response.text();
        console.log('   ✅ API do Gemini está funcionando!');
        console.log('   📥 Resposta:', response.trim());
        console.log('\n' + '='.repeat(50));
        console.log('✅ DIAGNÓSTICO COMPLETO: Tudo está funcionando!');
        process.exit(0);
      })
      .catch(err => {
        console.log('   ❌ Erro ao chamar API do Gemini:');
        console.log('   📝 Mensagem:', err.message);
        if (err.message.includes('API_KEY_INVALID')) {
          console.log('   ⚠️ A API key parece ser inválida');
        } else if (err.message.includes('QUOTA')) {
          console.log('   ⚠️ Cota da API excedida');
        } else if (err.message.includes('PERMISSION')) {
          console.log('   ⚠️ Sem permissão - verifique as permissões da API key');
        }
        console.log('\n' + '='.repeat(50));
        console.log('❌ DIAGNÓSTICO: Problema encontrado na API');
        process.exit(1);
      });
  } catch (error) {
    console.log('   ❌ Erro ao inicializar cliente Gemini:');
    console.log('   📝 Mensagem:', error.message);
    console.log('\n' + '='.repeat(50));
    console.log('❌ DIAGNÓSTICO: Erro na inicialização');
    process.exit(1);
  }
} else {
  console.log('   ⚠️ Não é possível testar - API key não configurada');
  console.log('\n' + '='.repeat(50));
  console.log('❌ DIAGNÓSTICO: API key não configurada');
  console.log('\n📋 PRÓXIMOS PASSOS:');
  console.log('1. Obtenha uma API key em: https://makersuite.google.com/app/apikey');
  console.log('2. Adicione no arquivo server/.env: GEMINI_API_KEY=sua-chave-aqui');
  console.log('3. Reinicie o servidor');
  process.exit(1);
}

