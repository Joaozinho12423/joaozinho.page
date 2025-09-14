// Verifica se o Firebase está inicializado
if (!firebase.apps.length) {
    console.error("Firebase não foi inicializado!");
} else {
    console.log("Firebase está pronto para uso");
}

// Referências do Firebase
const auth = firebase.auth();
const db = firebase.firestore();

// Elementos da página
console.log("Carregando elementos da página...");
const userNameElement = document.getElementById('userName');
const userEmailElement = document.getElementById('userEmail');
const userFullNameElement = document.getElementById('userFullName');
const userSinceElement = document.getElementById('userSince');
const lastLoginElement = document.getElementById('lastLogin');
const userAvatarElement = document.getElementById('userAvatar');
const logoutBtn = document.getElementById('logoutBtn');
const backToAppBtn = document.getElementById('backToAppBtn');

// Verifique se todos os elementos foram encontrados
console.log("Elementos carregados:", {
    userNameElement,
    userEmailElement, 
    userFullNameElement,
    userSinceElement,
    lastLoginElement,
    logoutBtn,
    backToAppBtn
});

// Verificar autenticação e carregar dados do usuário
auth.onAuthStateChanged((user) => {
    console.log("Estado de autenticação alterado:", user);
    if (user) {
        console.log("Usuário autenticado:", user);
        loadUserData(user);
    } else {
        console.log("Nenhum usuário autenticado, redirecionando...");
        window.location.href = "cadastro.html";
    }
});

// ... restante do código ...

// Carregar dados do usuário
function loadUserData(user) {
    // Dados básicos do authentication
    userEmailElement.textContent = user.email;
    
    // Formatar datas
    const creationDate = new Date(user.metadata.creationTime);
    userSinceElement.textContent = creationDate.toLocaleDateString('pt-BR');
    
    const lastSignInTime = new Date(user.metadata.lastSignInTime);
    lastLoginElement.textContent = lastSignInTime.toLocaleString('pt-BR');
    
    // Tentar carregar dados adicionais do Firestore
    db.collection('users').doc(user.uid).get()
        .then((doc) => {
            if (doc.exists) {
                const userData = doc.data();
                console.log("Dados do usuário:", userData);
                
                // Preencher dados do perfil
                userNameElement.textContent = userData.fullName || user.displayName || 'Usuário';
                userFullNameElement.textContent = userData.fullName || user.displayName || 'Nome não informado';
            } else {
                console.log("Nenhum dado adicional encontrado para este usuário");
                // Usar dados básicos do auth
                userNameElement.textContent = user.displayName || 'Usuário';
                userFullNameElement.textContent = user.displayName || 'Nome não informado';
                
                // Criar documento padrão se não existir
                createDefaultUserProfile(user);
            }
        })
        .catch((error) => {
            console.error("Erro ao carregar dados do usuário:", error);
            // Usar dados básicos do auth em caso de erro
            userNameElement.textContent = user.displayName || 'Usuário';
            userFullNameElement.textContent = user.displayName || 'Nome não informado';
        });
}

// Criar perfil padrão no Firestore
function createDefaultUserProfile(user) {
    const userData = {
        uid: user.uid,
        email: user.email,
        fullName: user.displayName || '',
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    
    db.collection('users').doc(user.uid).set(userData)
        .then(() => {
            console.log("Perfil padrão criado com sucesso");
        })
        .catch((error) => {
            console.error("Erro ao criar perfil padrão:", error);
        });
}

// Logout
logoutBtn.addEventListener('click', () => {
    if (confirm("Tem certeza que deseja sair?")) {
        auth.signOut()
            .then(() => {
                console.log("Usuário deslogado com sucesso");
                window.location.href = "cadastro.html";
            })
            .catch((error) => {
                console.error("Erro ao fazer logout:", error);
            });
    }
});

// Voltar para o aplicativo principal
backToAppBtn.addEventListener('click', () => {
    window.location.href = "index.html";
});