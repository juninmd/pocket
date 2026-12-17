import { navigateTo } from './navigation';

describe('navigateTo', () => {
    it('should set window.location.href', () => {
        navigateTo('#reader');
        expect(window.location.hash).toBe('#reader');
    });
});
