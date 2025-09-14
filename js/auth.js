// Verifica se o Firebase está inicializado
if (!firebase.apps.length) {
    console.error("Firebase não foi inicializado!");
} else {
    console.log("Firebase está pronto para uso");
}

// Referências do Firebase
const auth = firebase.auth();
let db = null; // Inicialize como null

// Tente inicializar o Firestore, mas não quebre se não estiver disponível
try {
    db = firebase.firestore();
    console.log("Firestore inicializado com sucesso");
} catch (error) {
    console.error("Erro ao inicializar Firestore:", error);
}

const provider = new firebase.auth.GoogleAuthProvider();

// FUNÇÃO PARA SALVAR O NOME DO USUÁRIO (modificada para garantir redirecionamento)
function saveUserName(user, name) {
    // Atualizar o perfil do usuário no Authentication
    return user.updateProfile({
        displayName: name
    }).then(() => {
        console.log("Nome salvo no Authentication com sucesso!");
        
        // Verificar se o Firestore está disponível antes de usar
        if (!db) {
            console.warn("Firestore não disponível, pulando salvamento...");
            return Promise.resolve(); // Retorna uma promise vazia
        }
        
        // Salvar informações adicionais no Firestore
        return db.collection('users').doc(user.uid).set({
            uid: user.uid,
            email: user.email,
            fullName: name,
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            lastLogin: firebase.firestore.FieldValue.serverTimestamp()
        }, { merge: true });
    }).then(() => {
        console.log("Dados salvos com sucesso!");
    }).catch((error) => {
        console.error("Erro ao salvar nome:", error);
        // Não impedir o redirecionamento mesmo em caso de erro
        return Promise.resolve();
    });
}

// Função para verificar autenticação e redirecionar se já estiver logado
function checkAuthState() {
    auth.onAuthStateChanged((user) => {
        console.log("Estado da autenticação:", user ? "Logado" : "Deslogado");
        // Se o usuário estiver logado E estiver na página de cadastro/login, redirecionar
        if (user && (window.location.pathname.endsWith('cadastro.html') || 
                     window.location.pathname.endsWith('index.html'))) {
            console.log("Usuário já logado, redirecionando para perfil...");
            window.location.href = "perfil.html";
        }
    });
}

// Chamar a função de verificação de autenticação
checkAuthState();

// CADASTRO (modificado para garantir redirecionamento mesmo em caso de erro no Firestore)
document.getElementById("registerForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    console.log("Tentando cadastrar...");
    
    const email = document.getElementById("regEmail").value;
    const password = document.getElementById("regPassword").value;
    const name = document.getElementById("regName").value;
    const errorElement = document.getElementById("regErrorMessage");

    auth.createUserWithEmailAndPassword(email, password)
        .then((userCredential) => {
            // Usuário criado com sucesso
            const user = userCredential.user;
            
            // Salvar nome do usuário (não bloquear redirecionamento em caso de erro)
            return saveUserName(user, name)
                .then(() => {
                    // Redirecionar após salvar o nome (mesmo que tenha dado erro)
                    console.log("Redirecionando para perfil.html");
                    window.location.href = "perfil.html";
                })
                .catch((error) => {
                    // Mesmo com erro, redirecionar para o perfil
                    console.error("Erro ao salvar nome, mas redirecionando mesmo assim:", error);
                    window.location.href = "perfil.html";
                });
        })
        .catch((error) => {
            console.error("Erro no cadastro:", error);
            errorElement.textContent = `Erro: ${error.message}`;
            errorElement.style.display = "block";
        });
});

// LOGIN (garantir redirecionamento)
document.getElementById("loginForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = document.getElementById("loginEmail").value;
    const password = document.getElementById("loginPassword").value;
    const errorElement = document.getElementById("loginErrorMessage");

    auth.signInWithEmailAndPassword(email, password)
        .then((userCredential) => {
            const user = userCredential.user;
            
            // Atualizar último login no Firestore (se disponível)
            if (db) {
                db.collection('users').doc(user.uid).update({
                    lastLogin: firebase.firestore.FieldValue.serverTimestamp()
                }).catch(error => {
                    console.error("Erro ao atualizar último login:", error);
                    // Não impedir o redirecionamento em caso de erro
                });
            }
            
            // Redirecionar para perfil
            window.location.href = "perfil.html";
        })
        .catch((error) => {
            errorElement.textContent = "E-mail ou senha incorretos";
            errorElement.style.display = "block";
        });
});
// LOGIN COM GOOGLE (VERSÃO CORRIGIDA)
["googleLogin", "googleLoginAlt"].forEach(id => {
    document.getElementById(id)?.addEventListener("click", (e) => {
        e.preventDefault();
        console.log("Iniciando login com Google...");
        
        auth.signInWithPopup(provider)
        .then((result) => {
            console.log("Login com Google bem-sucedido");
            const user = result.user;
            console.log("Usuário do Google:", user.displayName || user.email);
            
            // Salvar dados do usuário (não bloquear redirecionamento)
            return saveUserName(user, user.displayName || user.email)
                .then(() => {
                    console.log("Redirecionando para perfil.html após login Google");
                    window.location.href = "perfil.html";
                })
                .catch((error) => {
                    // Mesmo com erro, redirecionar
                    console.error("Erro ao salvar dados do Google, mas redirecionando:", error);
                    window.location.href = "perfil.html";
                });
        })
        .catch((error) => {
            console.error("Erro no login com Google:", error);
            console.error("Código do erro:", error.code);
            
            // Mostrar mensagem de erro para o usuário
            const errorElement = document.getElementById("loginErrorMessage") || 
                               document.getElementById("regErrorMessage");
            if (errorElement) {
                errorElement.textContent = "Erro ao fazer login com Google: " + error.message;
                errorElement.style.display = "block";
            }
            
            // Se for erro de popup bloqueado, sugerir solução
            if (error.code === "auth/popup-blocked") {
                alert("O popup de login foi bloqueado. Por favor, permita popups para este site.");
            }
        });
    });
});

// RECUPERAÇÃO DE SENHA
document.getElementById("passwordResetForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = document.getElementById("resetEmail").value;
    
    auth.sendPasswordResetEmail(email)
        .then(() => {
            alert("E-mail enviado com sucesso!");
            document.getElementById("passwordResetModal").style.display = "none";
        })
        .catch((error) => {
            document.getElementById("resetErrorMessage").textContent = error.message;
        });
});

// Gerenciamento do Modal de Recuperação
const passwordResetModal = document.getElementById("passwordResetModal");
const resetForm = document.getElementById("passwordResetForm");
const resetErrorElement = document.getElementById("resetErrorMessage");

// Abrir modal quando clicar em "Esqueceu sua senha"
document.getElementById("forgotPassword")?.addEventListener("click", (e) => {
    e.preventDefault();
    passwordResetModal.style.display = "block";
    resetErrorElement.textContent = "";
});

// Fechar modal
document.querySelector(".close")?.addEventListener("click", () => {
    passwordResetModal.style.display = "none";
});

// Fechar modal ao clicar fora
window.addEventListener("click", (e) => {
    if (e.target === passwordResetModal) {
        passwordResetModal.style.display = "none";
    }
});

// Envio do formulário de recuperação
resetForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("resetEmail").value;
    
    try {
        // Feedback visual durante o envio
        const submitBtn = resetForm.querySelector("button[type='submit']");
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Enviando...';
        
        await firebase.auth().sendPasswordResetEmail(email);
        
        // Sucesso
        alert(`E-mail de recuperação enviado para ${email}\nVerifique sua caixa de entrada e spam.`);
        passwordResetModal.style.display = "none";
    } catch (error) {
        console.error("Erro ao enviar e-mail:", error);
        
        // Tratamento de erros específicos
        let errorMessage;
        switch(error.code) {
            case "auth/invalid-email":
                errorMessage = "E-mail inválido";
                break;
            case "auth/user-not-found":
                errorMessage = "Nenhum usuário cadastrado com este e-mail";
                break;
            default:
                errorMessage = "Erro ao enviar e-mail. Tente novamente mais tarde.";
        }
        
        resetErrorElement.textContent = errorMessage;
        resetErrorElement.style.display = "block";
    } finally {
        const submitBtn = resetForm.querySelector("button[type='submit']");
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Enviar Link';
    }
});

// Função global de logout
window.logout = () => auth.signOut().then(() => window.location.href = "cadastro.html");

// Mostrar/Ocultar senha
function setupPasswordToggle(passwordId, toggleId) {
    const passwordInput = document.getElementById(passwordId);
    const toggleButton = document.getElementById(toggleId);
    
    if (passwordInput && toggleButton) {
        toggleButton.addEventListener('click', function(e) {
            e.preventDefault();
            const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
            passwordInput.setAttribute('type', type);
            
            // Alternar entre os ícones de olho aberto/fechado
            this.classList.toggle('fa-eye');
            this.classList.toggle('fa-eye-slash');
        });
    }
}

// Configurar para ambos os formulários
setupPasswordToggle('regPassword', 'toggleRegPassword');
setupPasswordToggle('loginPassword', 'toggleLoginPassword');