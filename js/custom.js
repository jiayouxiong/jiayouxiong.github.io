document.addEventListener('DOMContentLoaded', function() {
  // 状态管理对象
  const stateManager = {
    // 保存状态到localStorage
    saveState: function(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch (e) {
        console.warn('无法保存状态到localStorage:', e);
      }
    },
    
    // 从localStorage加载状态
    loadState: function(key, defaultValue) {
      try {
        const saved = localStorage.getItem(key);
        return saved ? JSON.parse(saved) : defaultValue;
      } catch (e) {
        console.warn('无法从localStorage加载状态:', e);
        return defaultValue;
      }
    },
    
    // 批量保存状态
    saveMultipleStates: function(stateMap) {
      try {
        Object.entries(stateMap).forEach(([key, value]) => {
          localStorage.setItem(key, JSON.stringify(value));
        });
      } catch (e) {
        console.warn('无法批量保存状态:', e);
      }
    },
    
    // 批量加载状态
    loadMultipleStates: function(stateKeys) {
      const results = {};
      try {
        stateKeys.forEach(key => {
          const saved = localStorage.getItem(key);
          results[key] = saved ? JSON.parse(saved) : null;
        });
      } catch (e) {
        console.warn('无法批量加载状态:', e);
      }
      return results;
    }
  };

  // 代码块收起/展开功能
  function initCodeToggle() {
    const codeBlocks = document.querySelectorAll('pre code');
    codeBlocks.forEach((codeBlock, index) => {
      const pre = codeBlock.parentElement;
      
      // 如果已经有按钮，则跳过
      if (pre.previousElementSibling && pre.previousElementSibling.classList.contains('code-toggle-button')) {
        return;
      }
      
      // 创建按钮
      const toggleButton = document.createElement('button');
      toggleButton.className = 'code-toggle-button';
      toggleButton.textContent = '收起代码';
      toggleButton.type = 'button';
      toggleButton.setAttribute('aria-expanded', 'true');
      toggleButton.setAttribute('role', 'switch');
      toggleButton.tabIndex = 0;
      
      // 设置唯一ID
      const codeBlockId = pre.id || `code-block-${index}`;
      if (!pre.id) pre.id = codeBlockId;
      toggleButton.setAttribute('aria-controls', codeBlockId);
      
      // 插入按钮
      pre.parentNode.insertBefore(toggleButton, pre);
      
      // 检查保存的状态
      const savedState = stateManager.loadState(`code-toggle-${codeBlockId}`, false);
      if (savedState) {
        toggleCodeBlock(pre, toggleButton);
      }
      
      // 点击事件
      toggleButton.addEventListener('click', function() {
        toggleCodeBlock(pre, toggleButton);
      });
      
      // 键盘事件
      toggleButton.addEventListener('keydown', function(e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggleCodeBlock(pre, toggleButton);
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          if (pre.classList.contains('code-collapsed')) {
            toggleCodeBlock(pre, toggleButton);
          }
          // 展开后聚焦到代码块
          setTimeout(() => {
            codeBlock.focus();
          }, 500);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          if (!pre.classList.contains('code-collapsed')) {
            toggleCodeBlock(pre, toggleButton);
          }
        }
      });
      
      // 焦点样式提示
      toggleButton.addEventListener('focus-visible', function() {
        this.classList.add('focus-visible');
      });
      
      toggleButton.addEventListener('blur', function() {
        this.classList.remove('focus-visible');
      });
    });
  }
  
  function toggleCodeBlock(pre, button) {
    const isCollapsed = pre.classList.toggle('code-collapsed');
    button.textContent = isCollapsed ? '展开代码' : '收起代码';
    button.setAttribute('aria-expanded', !isCollapsed);
    
    // 保存状态
    const codeBlockId = pre.id;
    stateManager.saveState(`code-toggle-${codeBlockId}`, isCollapsed);
  }

  // 章节收起/展开功能
  function initSectionToggle() {
    // 创建CSS规则来处理章节内容的显示/隐藏
    const style = document.createElement('style');
    style.textContent = `
      .section-content-hidden {
        display: none !important;
      }
      
      /* 为嵌套章节添加缩进 */
      .section-wrapper {
        position: relative;
      }
      
      h2 + .section-wrapper {
        margin-left: 1rem;
      }
      
      h3 + .section-wrapper {
        margin-left: 2rem;
      }
      
      h4 + .section-wrapper {
        margin-left: 3rem;
      }
      
      h5 + .section-wrapper {
        margin-left: 4rem;
      }
      
      h6 + .section-wrapper {
        margin-left: 5rem;
      }
    `;
    document.head.appendChild(style);
    
    const headings = document.querySelectorAll('h1, h2, h3, h4, h5, h6');
    
    // 为每个标题创建包装器和切换按钮
    headings.forEach((heading, index) => {
      // 如果已经有按钮，则跳过
      if (heading.querySelector('.section-toggle-button')) {
        return;
      }
      
      // 获取标题ID或创建新ID
      let sectionId = heading.id;
      if (!sectionId) {
        sectionId = `section-${index}`;
        heading.id = sectionId;
      }
      
      // 创建切换按钮
      const toggleButton = document.createElement('button');
      toggleButton.className = 'section-toggle-button';
      toggleButton.textContent = '−';
      toggleButton.type = 'button';
      toggleButton.setAttribute('aria-expanded', 'true');
      toggleButton.setAttribute('role', 'button');
      toggleButton.tabIndex = 0;
      toggleButton.setAttribute('aria-controls', sectionId + '-content');
      
      // 插入按钮到标题前
      heading.insertBefore(toggleButton, heading.firstChild);
      
      // 创建一个标记来标识此标题的内容区域
      const contentId = sectionId + '-content';
      
      // 创建内容区域包装器
      const contentWrapper = document.createElement('div');
      contentWrapper.id = contentId;
      contentWrapper.className = 'section-content-wrapper';
      
      // 获取标题级别
      const level = parseInt(heading.tagName.slice(1));
      
      // 获取内容区域（从标题后一个元素到下一个同级或更高级标题之前）
      let nextElement = heading.nextElementSibling;
      let contentElements = [];
      
      while (nextElement) {
        const nextTag = nextElement.tagName;
        if (nextTag.startsWith('H') && parseInt(nextTag.slice(1)) <= level) {
          break;
        }
        
        contentElements.push(nextElement);
        nextElement = nextElement.nextElementSibling;
      }
      
      // 将内容区域元素移到contentWrapper中
      if (contentElements.length > 0) {
        // 插入包装器
        heading.parentNode.insertBefore(contentWrapper, heading.nextElementSibling);
        
        // 移动内容元素到包装器
        contentElements.forEach(element => {
          contentWrapper.appendChild(element);
        });
        
        // 检查保存的状态
        const savedState = stateManager.loadState(`section-toggle-${sectionId}`, false);
        if (savedState) {
          toggleSection(contentWrapper, toggleButton);
        }
        
        // 标题点击事件
        heading.addEventListener('click', function(e) {
          // 如果点击的是按钮，让按钮的点击事件处理
          if (e.target === toggleButton || toggleButton.contains(e.target)) {
            return;
          }
          toggleSection(contentWrapper, toggleButton);
        });
        
        // 按钮点击事件
        toggleButton.addEventListener('click', function() {
          toggleSection(contentWrapper, toggleButton);
        });
        
        // 按钮键盘事件
        toggleButton.addEventListener('keydown', function(e) {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggleSection(contentWrapper, toggleButton);
          } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (contentWrapper.classList.contains('section-content-hidden')) {
              toggleSection(contentWrapper, toggleButton);
            }
            // 展开后聚焦到内容区域的第一个可聚焦元素
            setTimeout(() => {
              const firstFocusable = contentWrapper.querySelector('button, a, input, textarea, select, [tabindex="0"]');
              if (firstFocusable) {
                firstFocusable.focus();
              }
            }, 100);
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (!contentWrapper.classList.contains('section-content-hidden')) {
              toggleSection(contentWrapper, toggleButton);
            }
          }
        });
        
        // 焦点样式提示
        toggleButton.addEventListener('focus-visible', function() {
          this.classList.add('focus-visible');
        });
        
        toggleButton.addEventListener('blur', function() {
          this.classList.remove('focus-visible');
        });
      }
    });
  }
  
  function toggleSection(contentWrapper, button) {
    const isCollapsed = contentWrapper.classList.toggle('section-content-hidden');
    
    if (isCollapsed) {
      button.textContent = '+';
      button.setAttribute('aria-expanded', 'false');
    } else {
      button.textContent = '−';
      button.setAttribute('aria-expanded', 'true');
    }
    
    // 保存状态
    const sectionId = contentWrapper.id.replace('-content-wrapper', '').replace('-content', '');
    stateManager.saveState(`section-toggle-${sectionId}`, isCollapsed);
  }
  
  // 初始化
  initCodeToggle();
  initSectionToggle();
});