(() => {
  'use strict';

  const CONFIG = Object.freeze({
    storageKeys: {
      todos: 'planMate.todos',
      users: 'planMate.users'
    },
    todoMaxLength: 60,
    toastDuration: 2800,
    userIdPattern: /^[A-Za-z][A-Za-z0-9]{3,15}$/,
    /** 관리자 비밀번호 (클라이언트 전용 데모용). 필요 시 변경하세요. */
    adminPassword: 'admin1234',
    passwordRules: {
      length: (value) => value.length >= 8,
      letter: (value) => /[A-Za-z]/.test(value),
      number: (value) => /\d/.test(value),
      special: (value) => /[!@#$%^&*(),.?":{}|<>_+\-=\[\]\\;/`~']/g.test(value)
    }
  });

  const DOM = {
    todoForm: document.querySelector('#todo-form'),
    todoInput: document.querySelector('#todo-input'),
    todoCounter: document.querySelector('#todo-counter'),
    todoMessage: document.querySelector('#todo-message'),
    todoList: document.querySelector('#todo-list'),
    todoEmpty: document.querySelector('#todo-empty'),
    todoBadge: document.querySelector('#todo-badge'),
    todoCount: document.querySelector('#todo-count'),
    signupForm: document.querySelector('#signup-form'),
    userIdInput: document.querySelector('#user-id'),
    userIdMessage: document.querySelector('#user-id-message'),
    userNameInput: document.querySelector('#user-name'),
    userNameMessage: document.querySelector('#user-name-message'),
    passwordInput: document.querySelector('#password'),
    passwordMessage: document.querySelector('#password-message'),
    passwordConfirmInput: document.querySelector('#password-confirm'),
    passwordConfirmMessage: document.querySelector('#password-confirm-message'),
    duplicateCheckButton: document.querySelector('#duplicate-check-button'),
    passwordRuleItems: document.querySelectorAll('[data-rule]'),
    passwordToggleButtons: document.querySelectorAll('[data-password-toggle]'),
    memberCount: document.querySelector('#member-count'),
    toastRegion: document.querySelector('#toast-region'),
    adminOpenButton: document.querySelector('#admin-open-button'),
    adminModal: document.querySelector('#admin-modal'),
    adminLogin: document.querySelector('#admin-login'),
    adminLoginForm: document.querySelector('#admin-login-form'),
    adminPasswordInput: document.querySelector('#admin-password'),
    adminPasswordMessage: document.querySelector('#admin-password-message'),
    adminPanel: document.querySelector('#admin-panel'),
    adminMemberCount: document.querySelector('#admin-member-count'),
    adminEmpty: document.querySelector('#admin-empty'),
    adminUserList: document.querySelector('#admin-user-list'),
    adminLogoutButton: document.querySelector('#admin-logout-button')
  };

  const StorageService = {
    load(key) {
      try {
        const storedValue = localStorage.getItem(key);
        if (!storedValue) return [];
        const parsedValue = JSON.parse(storedValue);
        return Array.isArray(parsedValue) ? parsedValue : [];
      } catch (error) {
        return [];
      }
    },
    save(key, data) {
      try {
        localStorage.setItem(key, JSON.stringify(data));
        return true;
      } catch (error) {
        return false;
      }
    }
  };

  const TodoModel = {
    todos: StorageService.load(CONFIG.storageKeys.todos),
    add(text) {
      const newTodo = {
        id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
        text,
        createdAt: new Date().toISOString()
      };
      this.todos.unshift(newTodo);
      return newTodo;
    },
    remove(todoId) {
      const previousLength = this.todos.length;
      this.todos = this.todos.filter(({ id }) => id !== todoId);
      return this.todos.length < previousLength;
    },
    persist() {
      return StorageService.save(CONFIG.storageKeys.todos, this.todos);
    },
    getCount() {
      return this.todos.length;
    }
  };

  const UserModel = {
    users: StorageService.load(CONFIG.storageKeys.users),
    isDuplicate(userId) {
      const normalizedId = userId.toLowerCase();
      return this.users.some((user) => user.userId.toLowerCase() === normalizedId);
    },
    add({ userId, userName, password }) {
      const newUser = {
        id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
        userId,
        userName,
        password,
        createdAt: new Date().toISOString()
      };
      this.users.push(newUser);
      return newUser;
    },
    remove(userId) {
      const previousLength = this.users.length;
      this.users = this.users.filter(({ id }) => id !== userId);
      return this.users.length < previousLength;
    },
    persist() {
      return StorageService.save(CONFIG.storageKeys.users, this.users);
    },
    getCount() {
      return this.users.length;
    }
  };

  const Validator = {
    validateTodo(value) {
      const trimmedValue = value.trim();
      if (!trimmedValue) {
        return { isValid: false, message: '일정 내용을 입력해 주세요.' };
      }
      if (trimmedValue.length > CONFIG.todoMaxLength) {
        return { isValid: false, message: `일정은 ${CONFIG.todoMaxLength}자 이내로 입력해 주세요.` };
      }
      return { isValid: true, value: trimmedValue, message: '' };
    },
    validateUserId(value) {
      if (!value.trim()) {
        return { isValid: false, message: '아이디를 입력해 주세요.' };
      }
      if (!CONFIG.userIdPattern.test(value)) {
        return { isValid: false, message: '영문자로 시작하는 영문·숫자 4~16자로 입력해 주세요.' };
      }
      return { isValid: true, message: '' };
    },
    validateUserName(value) {
      const trimmedValue = value.trim();
      if (!trimmedValue) {
        return { isValid: false, message: '이름을 입력해 주세요.' };
      }
      if (trimmedValue.length < 2) {
        return { isValid: false, message: '이름은 2자 이상 입력해 주세요.' };
      }
      return { isValid: true, value: trimmedValue, message: '' };
    },
    validatePassword(value) {
      const ruleResults = Object.entries(CONFIG.passwordRules).reduce((results, [ruleName, ruleValidator]) => {
        results[ruleName] = ruleValidator(value);
        return results;
      }, {});
      const isValid = Object.values(ruleResults).every(Boolean);
      return {
        isValid,
        ruleResults,
        message: isValid ? '' : '비밀번호 규칙을 모두 충족해 주세요.'
      };
    },
    validatePasswordConfirm(password, passwordConfirm) {
      if (!passwordConfirm) {
        return { isValid: false, message: '비밀번호를 다시 입력해 주세요.' };
      }
      if (password !== passwordConfirm) {
        return { isValid: false, message: '비밀번호가 일치하지 않습니다.' };
      }
      return { isValid: true, message: '비밀번호가 일치합니다.' };
    }
  };

  const View = {
    formatDate(isoDate) {
      const date = new Date(isoDate);
      return new Intl.DateTimeFormat('ko-KR', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }).format(date);
    },
    createTodoElement(todo, index) {
      const item = document.createElement('li');
      item.className = 'todo-list__item';
      item.dataset.todoId = todo.id;
      const order = document.createElement('span');
      order.className = 'todo-list__index';
      order.textContent = String(index + 1).padStart(2, '0');
      order.setAttribute('aria-hidden', 'true');
      const content = document.createElement('div');
      content.className = 'todo-list__content';
      const text = document.createElement('span');
      text.className = 'todo-list__text';
      text.textContent = todo.text;
      const date = document.createElement('time');
      date.className = 'todo-list__date';
      date.dateTime = todo.createdAt;
      date.textContent = View.formatDate(todo.createdAt);
      const deleteButton = document.createElement('button');
      deleteButton.className = 'todo-list__delete';
      deleteButton.type = 'button';
      deleteButton.dataset.action = 'delete';
      deleteButton.setAttribute('aria-label', `${todo.text} 일정 삭제`);
      deleteButton.textContent = '✕';
      content.append(text, date);
      item.append(order, content, deleteButton);
      return item;
    },
    renderTodos(todos) {
      const fragment = document.createDocumentFragment();
      todos.forEach((todo, index) => fragment.append(View.createTodoElement(todo, index)));
      DOM.todoList.replaceChildren(fragment);
      DOM.todoEmpty.hidden = todos.length > 0;
    },
    renderCounts(todoCount, memberCount) {
      DOM.todoBadge.textContent = `${todoCount}개`;
      DOM.todoCount.textContent = String(todoCount);
      DOM.memberCount.textContent = String(memberCount);
    },
    setFieldState(input, messageElement, state, message) {
      input.classList.remove('is-error', 'is-success');
      messageElement.classList.remove('is-error', 'is-success');
      if (state === 'error') {
        input.classList.add('is-error');
        messageElement.classList.add('is-error');
        input.setAttribute('aria-invalid', 'true');
      } else if (state === 'success') {
        input.classList.add('is-success');
        messageElement.classList.add('is-success');
        input.setAttribute('aria-invalid', 'false');
      } else {
        input.removeAttribute('aria-invalid');
      }
      messageElement.textContent = message;
    },
    renderPasswordRules(ruleResults) {
      DOM.passwordRuleItems.forEach((item) => {
        const ruleName = item.dataset.rule;
        item.classList.toggle('is-valid', Boolean(ruleResults[ruleName]));
      });
    },
    renderTodoCounter(length) {
      DOM.todoCounter.textContent = `${length} / ${CONFIG.todoMaxLength}`;
    },
    showToast(message, type = 'success') {
      const toast = document.createElement('div');
      toast.className = `toast toast--${type}`;
      toast.setAttribute('role', type === 'error' ? 'alert' : 'status');
      const icon = document.createElement('span');
      icon.className = 'toast__icon';
      icon.setAttribute('aria-hidden', 'true');
      icon.textContent = type === 'error' ? '!' : '✓';
      const text = document.createElement('p');
      text.className = 'toast__message';
      text.textContent = message;
      toast.append(icon, text);
      DOM.toastRegion.append(toast);
      window.setTimeout(() => toast.remove(), CONFIG.toastDuration);
    },
    resetSignupForm() {
      DOM.signupForm.reset();
      [
        [DOM.userIdInput, DOM.userIdMessage],
        [DOM.userNameInput, DOM.userNameMessage],
        [DOM.passwordInput, DOM.passwordMessage],
        [DOM.passwordConfirmInput, DOM.passwordConfirmMessage]
      ].forEach(([input, message]) => View.setFieldState(input, message, 'default', ''));
      View.renderPasswordRules({});
    },
    openAdminModal() {
      DOM.adminModal.hidden = false;
      document.body.style.overflow = 'hidden';
      DOM.adminPasswordInput.focus();
    },
    closeAdminModal() {
      DOM.adminModal.hidden = true;
      document.body.style.overflow = '';
      View.resetAdminLogin();
    },
    resetAdminLogin() {
      DOM.adminLoginForm.reset();
      View.setFieldState(DOM.adminPasswordInput, DOM.adminPasswordMessage, 'default', '');
      DOM.adminLogin.hidden = false;
      DOM.adminPanel.hidden = true;
      DOM.adminUserList.replaceChildren();
    },
    showAdminPanel() {
      DOM.adminLogin.hidden = true;
      DOM.adminPanel.hidden = false;
      View.renderAdminUsers(UserModel.users);
    },
    createAdminUserElement(user) {
      const item = document.createElement('li');
      item.className = 'admin-user-list__item';
      item.dataset.userId = user.id;
      const avatar = document.createElement('span');
      avatar.className = 'admin-user-list__avatar';
      avatar.setAttribute('aria-hidden', 'true');
      avatar.textContent = (user.userName || user.userId).charAt(0);
      const info = document.createElement('div');
      info.className = 'admin-user-list__info';
      const name = document.createElement('span');
      name.className = 'admin-user-list__name';
      name.textContent = `${user.userName} (@${user.userId})`;
      const meta = document.createElement('span');
      meta.className = 'admin-user-list__meta';
      meta.textContent = `가입일 · ${View.formatDate(user.createdAt)}`;
      const deleteButton = document.createElement('button');
      deleteButton.className = 'admin-user-list__delete';
      deleteButton.type = 'button';
      deleteButton.dataset.action = 'delete-user';
      deleteButton.setAttribute('aria-label', `${user.userName} 회원 삭제`);
      deleteButton.textContent = '✕';
      info.append(name, meta);
      item.append(avatar, info, deleteButton);
      return item;
    },
    renderAdminUsers(users) {
      const fragment = document.createDocumentFragment();
      users.forEach((user) => fragment.append(View.createAdminUserElement(user)));
      DOM.adminUserList.replaceChildren(fragment);
      DOM.adminEmpty.hidden = users.length > 0;
      DOM.adminMemberCount.textContent = `가입 회원 ${users.length}명`;
    }
  };

  const Controller = {
    isUserIdChecked: false,
    checkedUserId: '',
    isAdminAuthenticated: false,
    init() {
      View.renderTodos(TodoModel.todos);
      View.renderCounts(TodoModel.getCount(), UserModel.getCount());
      View.renderTodoCounter(DOM.todoInput.value.length);
      this.bindEvents();
    },
    bindEvents() {
      DOM.todoForm.addEventListener('submit', (event) => this.handleTodoSubmit(event));
      DOM.todoInput.addEventListener('input', () => this.handleTodoInput());
      DOM.todoList.addEventListener('click', (event) => this.handleTodoListClick(event));
      DOM.duplicateCheckButton.addEventListener('click', () => this.handleDuplicateCheck());
      DOM.userIdInput.addEventListener('input', () => this.handleUserIdInput());
      DOM.userNameInput.addEventListener('input', () => this.handleUserNameInput());
      DOM.passwordInput.addEventListener('input', () => this.handlePasswordInput());
      DOM.passwordConfirmInput.addEventListener('input', () => this.handlePasswordConfirmInput());
      DOM.passwordToggleButtons.forEach((button) => {
        button.addEventListener('click', () => this.handlePasswordToggle(button));
      });
      DOM.signupForm.addEventListener('submit', (event) => this.handleSignupSubmit(event));
      DOM.adminOpenButton.addEventListener('click', () => this.handleAdminOpen());
      DOM.adminLoginForm.addEventListener('submit', (event) => this.handleAdminLogin(event));
      DOM.adminLogoutButton.addEventListener('click', () => this.handleAdminLogout());
      DOM.adminUserList.addEventListener('click', (event) => this.handleAdminUserListClick(event));
      DOM.adminModal.addEventListener('click', (event) => {
        if (event.target.matches('[data-admin-close]')) this.handleAdminClose();
      });
      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && !DOM.adminModal.hidden) this.handleAdminClose();
      });
      document.querySelectorAll('.button').forEach((button) => {
        button.addEventListener('pointerdown', () => button.classList.add('is-pressed'));
        button.addEventListener('pointerup', () => button.classList.remove('is-pressed'));
        button.addEventListener('pointerleave', () => button.classList.remove('is-pressed'));
      });
    },
    handleTodoInput() {
      View.renderTodoCounter(DOM.todoInput.value.length);
      if (DOM.todoInput.value.trim()) {
        View.setFieldState(DOM.todoInput, DOM.todoMessage, 'default', '');
      }
    },
    handleTodoSubmit(event) {
      event.preventDefault();
      const validation = Validator.validateTodo(DOM.todoInput.value);
      if (!validation.isValid) {
        View.setFieldState(DOM.todoInput, DOM.todoMessage, 'error', validation.message);
        DOM.todoInput.focus();
        return;
      }
      TodoModel.add(validation.value);
      const isSaved = TodoModel.persist();
      if (!isSaved) {
        TodoModel.remove(TodoModel.todos[0].id);
        View.showToast('일정을 저장하지 못했습니다. 브라우저 저장 공간을 확인해 주세요.', 'error');
        return;
      }
      View.renderTodos(TodoModel.todos);
      View.renderCounts(TodoModel.getCount(), UserModel.getCount());
      DOM.todoForm.reset();
      View.renderTodoCounter(0);
      View.setFieldState(DOM.todoInput, DOM.todoMessage, 'success', '일정이 추가되었습니다.');
      View.showToast('새 일정이 추가되었습니다.');
      DOM.todoInput.focus();
    },
    handleTodoListClick(event) {
      const deleteButton = event.target.closest('[data-action="delete"]');
      if (!deleteButton) return;
      const todoItem = deleteButton.closest('[data-todo-id]');
      if (!todoItem) return;
      const removedTodo = TodoModel.todos.find(({ id }) => id === todoItem.dataset.todoId);
      const wasRemoved = TodoModel.remove(todoItem.dataset.todoId);
      if (!wasRemoved) return;
      if (!TodoModel.persist()) {
        if (removedTodo) TodoModel.todos.unshift(removedTodo);
        View.showToast('일정 삭제 내용을 저장하지 못했습니다.', 'error');
        return;
      }
      todoItem.classList.add('is-removing');
      window.setTimeout(() => {
        View.renderTodos(TodoModel.todos);
        View.renderCounts(TodoModel.getCount(), UserModel.getCount());
      }, 280);
      View.showToast('일정이 삭제되었습니다.');
    },
    handleUserIdInput() {
      this.isUserIdChecked = false;
      this.checkedUserId = '';
      const userId = DOM.userIdInput.value.trim();
      if (!userId) {
        View.setFieldState(DOM.userIdInput, DOM.userIdMessage, 'default', '');
        return;
      }
      const validation = Validator.validateUserId(userId);
      View.setFieldState(
        DOM.userIdInput,
        DOM.userIdMessage,
        validation.isValid ? 'default' : 'error',
        validation.message
      );
    },
    handleDuplicateCheck() {
      const userId = DOM.userIdInput.value.trim();
      const validation = Validator.validateUserId(userId);
      if (!validation.isValid) {
        this.isUserIdChecked = false;
        View.setFieldState(DOM.userIdInput, DOM.userIdMessage, 'error', validation.message);
        DOM.userIdInput.focus();
        return;
      }
      if (UserModel.isDuplicate(userId)) {
        this.isUserIdChecked = false;
        this.checkedUserId = '';
        View.setFieldState(DOM.userIdInput, DOM.userIdMessage, 'error', '이미 사용 중인 아이디입니다.');
        return;
      }
      this.isUserIdChecked = true;
      this.checkedUserId = userId;
      View.setFieldState(DOM.userIdInput, DOM.userIdMessage, 'success', '사용 가능한 아이디입니다.');
    },
    handleUserNameInput() {
      const value = DOM.userNameInput.value;
      if (!value) {
        View.setFieldState(DOM.userNameInput, DOM.userNameMessage, 'default', '');
        return;
      }
      const validation = Validator.validateUserName(value);
      View.setFieldState(
        DOM.userNameInput,
        DOM.userNameMessage,
        validation.isValid ? 'success' : 'error',
        validation.message || '사용 가능한 이름입니다.'
      );
    },
    handlePasswordInput() {
      const validation = Validator.validatePassword(DOM.passwordInput.value);
      View.renderPasswordRules(validation.ruleResults);
      if (!DOM.passwordInput.value) {
        View.setFieldState(DOM.passwordInput, DOM.passwordMessage, 'default', '');
      } else {
        View.setFieldState(
          DOM.passwordInput,
          DOM.passwordMessage,
          validation.isValid ? 'success' : 'error',
          validation.isValid ? '안전한 비밀번호입니다.' : validation.message
        );
      }
      if (DOM.passwordConfirmInput.value) this.handlePasswordConfirmInput();
    },
    handlePasswordConfirmInput() {
      const validation = Validator.validatePasswordConfirm(
        DOM.passwordInput.value,
        DOM.passwordConfirmInput.value
      );
      if (!DOM.passwordConfirmInput.value) {
        View.setFieldState(DOM.passwordConfirmInput, DOM.passwordConfirmMessage, 'default', '');
        return;
      }
      View.setFieldState(
        DOM.passwordConfirmInput,
        DOM.passwordConfirmMessage,
        validation.isValid ? 'success' : 'error',
        validation.message
      );
    },
    handlePasswordToggle(button) {
      const targetInput = document.querySelector(`#${button.dataset.passwordToggle}`);
      if (!targetInput) return;
      const shouldShow = targetInput.type === 'password';
      targetInput.type = shouldShow ? 'text' : 'password';
      button.textContent = shouldShow ? '숨김' : '보기';
      button.setAttribute('aria-label', shouldShow ? '비밀번호 숨기기' : '비밀번호 표시');
    },
    validateSignupForm() {
      const userId = DOM.userIdInput.value.trim();
      const userNameValidation = Validator.validateUserName(DOM.userNameInput.value);
      const userIdValidation = Validator.validateUserId(userId);
      const passwordValidation = Validator.validatePassword(DOM.passwordInput.value);
      const passwordConfirmValidation = Validator.validatePasswordConfirm(
        DOM.passwordInput.value,
        DOM.passwordConfirmInput.value
      );
      View.setFieldState(
        DOM.userIdInput,
        DOM.userIdMessage,
        userIdValidation.isValid && this.isUserIdChecked && this.checkedUserId === userId ? 'success' : 'error',
        !userIdValidation.isValid
          ? userIdValidation.message
          : this.isUserIdChecked && this.checkedUserId === userId
            ? '사용 가능한 아이디입니다.'
            : '아이디 중복 확인을 완료해 주세요.'
      );
      View.setFieldState(
        DOM.userNameInput,
        DOM.userNameMessage,
        userNameValidation.isValid ? 'success' : 'error',
        userNameValidation.message || '사용 가능한 이름입니다.'
      );
      View.setFieldState(
        DOM.passwordInput,
        DOM.passwordMessage,
        passwordValidation.isValid ? 'success' : 'error',
        passwordValidation.message || '안전한 비밀번호입니다.'
      );
      View.renderPasswordRules(passwordValidation.ruleResults);
      View.setFieldState(
        DOM.passwordConfirmInput,
        DOM.passwordConfirmMessage,
        passwordConfirmValidation.isValid ? 'success' : 'error',
        passwordConfirmValidation.message
      );
      const fieldResults = [
        { input: DOM.userIdInput, isValid: userIdValidation.isValid && this.isUserIdChecked && this.checkedUserId === userId },
        { input: DOM.userNameInput, isValid: userNameValidation.isValid },
        { input: DOM.passwordInput, isValid: passwordValidation.isValid },
        { input: DOM.passwordConfirmInput, isValid: passwordConfirmValidation.isValid }
      ];
      return {
        isValid: fieldResults.every(({ isValid }) => isValid),
        firstInvalidInput: fieldResults.find(({ isValid }) => !isValid)?.input,
        values: {
          userId,
          userName: userNameValidation.value,
          password: DOM.passwordInput.value
        }
      };
    },
    handleSignupSubmit(event) {
      event.preventDefault();
      const formValidation = this.validateSignupForm();
      if (!formValidation.isValid) {
        formValidation.firstInvalidInput?.focus();
        View.showToast('입력 내용을 다시 확인해 주세요.', 'error');
        return;
      }
      if (UserModel.isDuplicate(formValidation.values.userId)) {
        this.isUserIdChecked = false;
        View.setFieldState(DOM.userIdInput, DOM.userIdMessage, 'error', '이미 사용 중인 아이디입니다.');
        DOM.userIdInput.focus();
        return;
      }
      const newUser = UserModel.add(formValidation.values);
      if (!UserModel.persist()) {
        UserModel.users = UserModel.users.filter(({ id }) => id !== newUser.id);
        View.showToast('회원 정보를 저장하지 못했습니다. 브라우저 저장 공간을 확인해 주세요.', 'error');
        return;
      }
      this.isUserIdChecked = false;
      this.checkedUserId = '';
      View.resetSignupForm();
      View.renderCounts(TodoModel.getCount(), UserModel.getCount());
      if (this.isAdminAuthenticated && !DOM.adminPanel.hidden) {
        View.renderAdminUsers(UserModel.users);
      }
      View.showToast(`${newUser.userName}님의 회원가입이 완료되었습니다.`);
      DOM.userIdInput.focus();
    },
    handleAdminOpen() {
      View.openAdminModal();
      if (this.isAdminAuthenticated) {
        View.showAdminPanel();
      }
    },
    handleAdminClose() {
      this.isAdminAuthenticated = false;
      View.closeAdminModal();
    },
    handleAdminLogin(event) {
      event.preventDefault();
      const password = DOM.adminPasswordInput.value;
      if (!password) {
        View.setFieldState(DOM.adminPasswordInput, DOM.adminPasswordMessage, 'error', '비밀번호를 입력해 주세요.');
        DOM.adminPasswordInput.focus();
        return;
      }
      if (password !== CONFIG.adminPassword) {
        View.setFieldState(DOM.adminPasswordInput, DOM.adminPasswordMessage, 'error', '비밀번호가 올바르지 않습니다.');
        DOM.adminPasswordInput.focus();
        View.showToast('관리자 비밀번호가 올바르지 않습니다.', 'error');
        return;
      }
      this.isAdminAuthenticated = true;
      View.setFieldState(DOM.adminPasswordInput, DOM.adminPasswordMessage, 'success', '');
      View.showAdminPanel();
      View.showToast('관리자 인증이 완료되었습니다.');
    },
    handleAdminLogout() {
      this.isAdminAuthenticated = false;
      View.resetAdminLogin();
      DOM.adminPasswordInput.focus();
      View.showToast('관리자 로그아웃되었습니다.');
    },
    handleAdminUserListClick(event) {
      const deleteButton = event.target.closest('[data-action="delete-user"]');
      if (!deleteButton || !this.isAdminAuthenticated) return;
      const userItem = deleteButton.closest('[data-user-id]');
      if (!userItem) return;
      const targetId = userItem.dataset.userId;
      const removedUser = UserModel.users.find(({ id }) => id === targetId);
      if (!removedUser) return;
      const confirmed = window.confirm(
        `"${removedUser.userName}" (@${removedUser.userId}) 회원을 삭제하시겠습니까?\n이 작업은 되돌릴 수 없습니다.`
      );
      if (!confirmed) return;
      const wasRemoved = UserModel.remove(targetId);
      if (!wasRemoved) return;
      if (!UserModel.persist()) {
        UserModel.users.push(removedUser);
        View.showToast('회원 삭제 내용을 저장하지 못했습니다.', 'error');
        return;
      }
      userItem.classList.add('is-removing');
      window.setTimeout(() => {
        View.renderAdminUsers(UserModel.users);
        View.renderCounts(TodoModel.getCount(), UserModel.getCount());
      }, 280);
      View.showToast(`${removedUser.userName} 회원이 삭제되었습니다.`);
    }
  };

  Controller.init();
})();
