/**
         * 단순 산술 연산 계산기 (숫자 2개, 연산자 1개 기반)
         * - 연속된 복잡한 식보다는 1회 연산 후 초기화 또는 새로운 연산을 대기하도록 설계되었습니다.
         */

const display = document.getElementById('display');
const buttonsContainer = document.getElementById('buttons-container');

// 상태 관리 변수
let currentNumber = '';   // 현재 입력 중인 숫자
let previousNumber = '';  // 이전에 입력된 첫 번째 숫자
let selectedOperator = null; // 선택된 연산자

// 계산기 버튼 설정 배열 (데이터 기반 렌더링)
const buttonConfig = [
    { label: '7', type: 'number' }, { label: '8', type: 'number' }, { label: '9', type: 'number' }, { label: '/', type: 'operator' },
    { label: '4', type: 'number' }, { label: '5', type: 'number' }, { label: '6', type: 'number' }, { label: '*', type: 'operator' },
    { label: '1', type: 'number' }, { label: '2', type: 'number' }, { label: '3', type: 'number' }, { label: '-', type: 'operator' },
    { label: 'C', type: 'clear' },  { label: '0', type: 'number' }, { label: '=', type: 'calculate' },{ label: '+', type: 'operator' }
];

/**
 * 1. initCalculator()
 * - 설정된 배열을 순회하며 DOM 요소를 동적으로 생성합니다 (DRY 원칙 반영).
 * - 접근성을 위한 aria-label과 role을 부여하고 이벤트 리스너를 할당합니다.
 */
function initCalculator() {
    buttonConfig.forEach(btn => {
        const buttonElement = document.createElement('button');
        buttonElement.textContent = btn.label;
        buttonElement.classList.add('calculator__button');
        
        // 접근성 추가
        buttonElement.setAttribute('role', 'button');
        buttonElement.setAttribute('aria-label', `${btn.label} 버튼`);

        // BEM Modifier 클래스 분기 추가
        if (btn.type === 'operator') {
            buttonElement.classList.add('calculator__button--operator');
        } else if (btn.type === 'clear' || btn.type === 'calculate') {
            buttonElement.classList.add('calculator__button--action');
        }

        // 이벤트 리스너 등록 (onClick 대신 addEventListener 사용)
        buttonElement.addEventListener('click', () => handleButtonClick(btn));
        
        buttonsContainer.appendChild(buttonElement);
    });
}

/**
 * 2. handleButtonClick(btn)
 * - 버튼 클릭 시 발생하는 이벤트를 타입별로 분기 처리합니다.
 */
function handleButtonClick(btn) {
    switch (btn.type) {
        case 'number':
            inputNumber(btn.label);
            break;
        case 'operator':
            inputOperator(btn.label);
            break;
        case 'clear':
            resetCalculator();
            break;
        case 'calculate':
            calculateResult();
            break;
    }
}

/**
 * 3. inputNumber(num)
 * - 숫자를 입력받아 화면에 업데이트합니다.
 */
function inputNumber(num) {
    // 연산 결과가 나온 직후 새 숫자를 누르면 완전히 초기화 후 새로 입력 (1회 연산 원칙)
    if (previousNumber !== '' && selectedOperator === null) {
        resetCalculator();
    }
    currentNumber += num;
    updateDisplay(currentNumber);
}

/**
 * 4. inputOperator(operator)
 * - 연산자를 저장하고 두 번째 숫자 입력을 대기합니다.
 */
function inputOperator(operator) {
    if (currentNumber === '' && previousNumber === '') return; // 아무것도 없을 때 연산자 무시
    
    // 이미 첫 번째 숫자와 연산자가 있는데 또 연산자를 누른 경우 연산자만 교체
    if (currentNumber === '' && previousNumber !== '') {
        selectedOperator = operator;
        return;
    }

    previousNumber = currentNumber;
    selectedOperator = operator;
    currentNumber = ''; // 두 번째 숫자를 받기 위해 비움
    
    // 화면에는 "10 +" 같이 보이도록 연출 (선택사항)
    updateDisplay(`${previousNumber} ${selectedOperator}`);
}

/**
 * 5. calculateResult()
 * - 입력받은 두 숫자와 연산자를 바탕으로 실제 계산을 수행합니다.
 */
function calculateResult() {
    if (previousNumber === '' || currentNumber === '' || selectedOperator === null) return;

    const num1 = parseFloat(previousNumber);
    const num2 = parseFloat(currentNumber);
    let result = 0;

    switch (selectedOperator) {
        case '+': result = num1 + num2; break;
        case '-': result = num1 - num2; break;
        case '*': result = num1 * num2; break;
        case '/': 
            if (num2 === 0) {
                alert("0으로 나눌 수 없습니다.");
                resetCalculator();
                return;
            }
            result = num1 / num2; 
            break;
    }

    updateDisplay(result);
    
    // 계산 완료 후 상태 초기화 (결과값을 previousNumber에 넣어두어 연계 동작을 막거나 활용)
    // 과제 요구사항 "한 번만 받아 계산되면 충분"에 맞추어 연산자를 비웁니다.
    previousNumber = result.toString();
    currentNumber = '';
    selectedOperator = null;
}

/**
 * 6. resetCalculator()
 * - 모든 상태 변수와 화면을 초기화합니다.
 */
function resetCalculator() {
    currentNumber = '';
    previousNumber = '';
    selectedOperator = null;
    updateDisplay('');
}

/**
 * 7. updateDisplay(value)
 * - 계산기 화면(input 태그)의 값을 갱신합니다.
 */
function updateDisplay(value) {
    display.value = value;
}

// 스크립트 로드 시 계산기 버튼 렌더링 실행
initCalculator();