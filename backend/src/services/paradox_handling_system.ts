export interface ParadoxCheck {
  isParadox: boolean;
  type?: string;
  description?: string;
}

export interface ParadoxResolution {
  resolution: string;
  explanation?: string;
}

export class ParadoxHandlingSystem {
  private paradoxPatterns = [
    {
      type: 'liar_paradox',
      pattern: /я лгун|i am lying|this statement is false/i,
      description: 'Парадокс лжеца'
    },
    {
      type: 'infinite_loop',
      pattern: /бесконечный цикл|infinite loop|while true/i,
      description: 'Бесконечный цикл'
    },
    {
      type: 'self_reference',
      pattern: /этот вопрос|this question|самоописание|self-description/i,
      description: 'Самоссылка'
    }
  ];

  async detectParadox(message: string): Promise<ParadoxCheck> {
    try {
      console.log(`[ParadoxHandler] Checking: "${message.substring(0, 50)}..."`);
      
      for (const pattern of this.paradoxPatterns) {
        if (pattern.pattern.test(message)) {
          console.log(`[ParadoxHandler] Detected ${pattern.type}: ${pattern.description}`);
          return {
            isParadox: true,
            type: pattern.type,
            description: pattern.description
          };
        }
      }

      // Проверка на логические противоречия
      if (this.hasLogicalContradiction(message)) {
        return {
          isParadox: true,
          type: 'logical_contradiction',
          description: 'Логическое противоречие'
        };
      }

      return { isParadox: false };
    } catch (error) {
      console.error('[ParadoxHandler] Error:', error);
      return { isParadox: false };
    }
  }

  async resolveParadox(message: string, paradoxCheck: ParadoxCheck): Promise<ParadoxResolution> {
    try {
      console.log(`[ParadoxHandler] Resolving ${paradoxCheck.type} paradox`);
      
      let resolution: string;
      let explanation: string;

      switch (paradoxCheck.type) {
        case 'liar_paradox':
          resolution = 'Это классический парадокс лжеца. В логике такие утверждения не могут быть одновременно истинными и ложными.';
          explanation = 'Парадокс возникает из-за самоссылки и противоречия между утверждением и его истинностью.';
          break;

        case 'infinite_loop':
          resolution = 'Бесконечные циклы в программировании нужно избегать. Используй условия выхода или ограничения по времени/итерациям.';
          explanation = 'Безусловные циклы могут зависить программу и потреблять ресурсы бесконечно.';
          break;

        case 'self_reference':
          resolution = 'Самоссылка может привести к парадоксам. Попробуй переформулировать вопрос без ссылки на самого себя.';
          explanation = 'Вопросы, которые ссылаются на сами себя, часто содержат логические противоречия.';
          break;

        case 'logical_contradiction':
          resolution = 'Обнаружено логическое противоречие. Проверь свои утверждения на взаимоисключающие условия.';
          explanation = 'Некоторые части сообщения противоречат друг другу.';
          break;

        default:
          resolution = 'Обнаружен потенциальный парадокс. Попробуй переформулировать вопрос.';
          explanation = 'Сложно дать однозначный ответ на противоречивое утверждение.';
      }

      return {
        resolution,
        explanation
      };
    } catch (error) {
      console.error('[ParadoxHandler] Error resolving paradox:', error);
      return {
        resolution: 'Сложно ответить на это утверждение из-за его структуры.',
        explanation: 'Возникла техническая ошибка при анализе.'
      };
    }
  }

  private hasLogicalContradiction(message: string): boolean {
    // Простая проверка на противоречия
    const contradictions = [
      { a: 'все', b: 'ничего' },
      { a: 'всегда', b: 'никогда' },
      { a: 'возможно', b: 'невозможно' },
      { a: 'истина', b: 'ложь' }
    ];

    const lowerMessage = message.toLowerCase();
    
    return contradictions.some(pair => 
      lowerMessage.includes(pair.a) && lowerMessage.includes(pair.b)
    );
  }
}

// Singleton
export const paradoxHandler = new ParadoxHandlingSystem();
