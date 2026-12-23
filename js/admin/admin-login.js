function showLoginFeedback(message, isError) {
  const feedbackEl = document.getElementById('login-feedback');
  if (!feedbackEl) {
    return;
  }

  feedbackEl.textContent = message;
  feedbackEl.classList.remove('feedback-error', 'feedback-success');

  if (message) {
    if (isError) {
      feedbackEl.classList.add('feedback-error');
    } else {
      feedbackEl.classList.add('feedback-success');
    }
  }
}

async function checkExistingSession() {
  try {
    await apiRequest('/api/auth/me');
    window.location.href = '/pages/admin/dashboard.html';
  } catch (error) {
    return;
  }
}

function initializeLoginPage() {
  checkExistingSession();

  const form = document.getElementById('login-form');
  const submitButton = document.getElementById('login-submit-btn');

  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    showLoginFeedback('', false);

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    if (!email || !password) {
      showLoginFeedback('Email and password are required.', true);
      return;
    }

    submitButton.disabled = true;
    submitButton.textContent = 'Signing in...';

    try {
      await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: email,
          password: password
        })
      });

      window.location.href = '/pages/admin/dashboard.html';
    } catch (error) {
      showLoginFeedback(error.message, true);
      submitButton.disabled = false;
      submitButton.textContent = 'Sign in';
    }
  });
}

document.addEventListener('DOMContentLoaded', function () {
  initializeLoginPage();
});
